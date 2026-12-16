/*
  Correcteur orthographique du MDT, dans un worker pour ne jamais bloquer la frappe.
  Hunspell (WebAssembly) + dictionnaire français de LibreOffice / Grammalecte (public/dict, MPL 2.0).
*/
import { loadModule } from "hunspell-asm";

type Hunspell = { spell(w: string): boolean; suggest(w: string): string[]; addWord(w: string): void };

// Vocabulaire du métier absent du dictionnaire
const MDT_WORDS = [
  "rookie", "rookies", "tazer", "tazé", "tazée", "dispatch", "gav", "pit", "bodycam", "bodycams", "dashcam", "dashcams",
  "k9", "stup", "stups", "meth", "glock", "spike", "spikes", "ped", "peds", "deputy", "deputies", "sheriff", "trooper", "troopers",
];

let ready: Promise<Hunspell> | null = null;

const DICT_VERSION = "fr-1";
/**
  Dictionnaire : version compressée (5 fois plus légère), gardée dans le cache du navigateur
  après le premier chargement. Retombe sur le fichier normal si besoin.
*/
async function loadDict(name: string): Promise<ArrayBuffer> {
  const url = `/dict/${name}.gz?v=${DICT_VERSION}`;
  let store: Cache | null = null;
  try {
    store = await caches.open("mdt-dictionnaire");
  } catch {}
  try {
    let res = (await store?.match(url)) ?? null;
    if (!res) {
      res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      await store?.put(url, res.clone()).catch(() => {});
    }
    const buf = await res.arrayBuffer();
    const b = new Uint8Array(buf);
    // Déjà décompressé par le navigateur ? Sinon on décompresse ici.
    if (b[0] !== 0x1f || b[1] !== 0x8b) return buf;
    return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  } catch {
    return (await fetch(`/dict/${name}`)).arrayBuffer();
  }
}
const cache = new Map<string, string[] | null>();

function boot(extra: string[]) {
  ready ??= (async () => {
    const [factory, aff, dic] = await Promise.all([
      loadModule(),
      loadDict("fr.aff"),
      loadDict("fr.dic"),
    ]);
    const h = factory.create(factory.mountBuffer(new Uint8Array(aff), "fr.aff"), factory.mountBuffer(new Uint8Array(dic), "fr.dic")) as Hunspell;
    for (const w of [...MDT_WORDS, ...extra]) h.addWord(w);
    return h;
  })();
  return ready;
}

/** null : mot correct ; sinon les suggestions (éventuellement vides). */
function check(h: Hunspell, word: string) {
  if (cache.has(word)) return cache.get(word)!;
  const res = h.spell(word) ? null : h.suggest(word).slice(0, 5);
  cache.set(word, res);
  return res;
}

type In =
  | { type: "init"; words: string[] }
  | { type: "check"; id: number; words: string[] }
  | { type: "add"; word: string };

self.onmessage = async (e: MessageEvent<In>) => {
  const m = e.data;
  if (m.type === "init") {
    await boot(m.words);
    return;
  }
  const h = await boot([]);
  if (m.type === "add") {
    h.addWord(m.word);
    cache.delete(m.word);
    return;
  }
  const out: Record<string, string[]> = {};
  for (const w of m.words) {
    const r = check(h, w);
    if (r) out[w] = r;
  }
  self.postMessage({ id: m.id, wrong: out });
};
