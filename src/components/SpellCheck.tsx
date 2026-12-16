"use client";

/*
  Correction orthographique de tous les champs de texte longs (zones de texte et éditeur de rapport).
  - Pendant la frappe, à la fin de chaque mot : correction automatique des fautes sûres
    (accents oubliés, une lettre en trop ou en moins) et majuscule en début de phrase.
    Ctrl+Z annule une correction.
  - Les mots douteux s'affichent sous le champ, avec des propositions en un clic.
  Les noms propres (mots qui commencent par une majuscule en milieu de phrase), sigles et nombres sont ignorés.
  Un champ peut s'exclure avec l'attribut data-nospell.
*/
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Field = HTMLTextAreaElement | HTMLElement;
type Issues = [string, string[]][];

const DICT_KEY = "mdt-dictionnaire";
const WORD = /[\p{L}\p{M}0-9'’-]+$/u;
const ALL_WORDS = /[\p{L}\p{M}0-9'’-]+/gu;
const END_OF_WORD = /^[\s.,;:!?)\]»…"]$/;

const strip = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const clean = (w: string) => w.replace(/^['’-]+|['’-]+$/g, "");

function field(t: EventTarget | null): Field | null {
  if (!(t instanceof HTMLElement)) return null;
  if (t instanceof HTMLTextAreaElement) return t.readOnly || t.disabled || t.closest("[data-nospell]") ? null : t;
  if (!t.isContentEditable) return null;
  const root = t.closest<HTMLElement>('[contenteditable="true"]');
  return root && !root.closest("[data-nospell]") ? root : null;
}

const isArea = (f: Field): f is HTMLTextAreaElement => f instanceof HTMLTextAreaElement;
const textOf = (f: Field) => (isArea(f) ? f.value : f.innerText);

/** Distance d'édition (avec inversion de deux lettres). */
function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

/** Mots courants où le dictionnaire hésite entre deux accents. */
const USUAL: Record<string, string> = {
  pres: "près", tres: "très", apres: "après", deja: "déjà", voila: "voilà", etait: "était", etaient: "étaient",
  meme: "même", memes: "mêmes", ca: "ça", "la-bas": "là-bas",
};

/** La correction sûre, s'il y en a une : sinon le mot reste souligné. */
function safeFix(word: string, sugg: string[]) {
  if (USUAL[word]) return USUAL[word];
  const list = sugg.filter((s) => !/\s/.test(s) && s.includes("-") === word.includes("-"));
  // Accents seuls : on garde la proposition la plus proche, s'il n'y a pas d'égalité
  const accents = list
    .filter((s) => strip(s).toLowerCase() === strip(word).toLowerCase() && s.length === word.length)
    .map((s) => ({ s, diff: [...s].filter((c, i) => c !== word[i]).length }))
    .sort((a, b) => a.diff - b.diff);
  if (accents.length) return accents.length === 1 || accents[0].diff < accents[1].diff ? accents[0].s : null;
  const [first, second] = list;
  if (first && distance(word, first) === 1 && (!second || distance(word, second) > 1)) return first;
  return null;
}

/** Début de phrase : rien avant, ou une fin de phrase, ou un retour à la ligne. */
function sentenceStart(before: string) {
  const t = before.replace(/[ \t ]+$/, "");
  return t === "" || /[.!?…\n]$/.test(t);
}

// ——— Worker partagé ———
let worker: Worker | null = null;
let seq = 0;
const waiting = new Map<number, (r: Record<string, string[]>) => void>();
const ignored = new Set<string>();

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL("../lib/spell/worker.ts", import.meta.url));
    worker.onmessage = (e: MessageEvent<{ id: number; wrong: Record<string, string[]> }>) => {
      waiting.get(e.data.id)?.(e.data.wrong);
      waiting.delete(e.data.id);
    };
    let words: string[] = [];
    try {
      words = JSON.parse(localStorage.getItem(DICT_KEY) ?? "[]");
    } catch {}
    worker.postMessage({ type: "init", words });
  }
  return worker;
}

function check(words: string[]): Promise<Record<string, string[]>> {
  const id = ++seq;
  return new Promise((resolve) => {
    // Un mot en minuscules ne reçoit que des propositions en minuscules
    waiting.set(id, (wrong) => {
      for (const w in wrong) if (w === w.toLowerCase()) wrong[w] = wrong[w].filter((s) => s === s.toLowerCase());
      resolve(wrong);
    });
    getWorker().postMessage({ type: "check", id, words: words.map((w) => w.replace(/’/g, "'")) });
  });
}

/** Les mots à vérifier d'un texte : en minuscules, sans chiffre (les noms propres et sigles sont laissés). */
function wordsOf(text: string) {
  const out = new Set<string>();
  for (const m of text.matchAll(ALL_WORDS)) {
    const w = clean(m[0]);
    if (w.length > 1 && !/\d/.test(w) && w === w.toLowerCase() && !ignored.has(w)) out.add(w);
  }
  return [...out];
}

// ——— Remplacements (passent par execCommand pour garder le Ctrl+Z) ———
let applying = false;
function insert(text: string) {
  applying = true;
  document.execCommand("insertText", false, text);
  applying = false;
}

function replaceAll(f: Field, word: string, by: string) {
  const re = new RegExp(`(?<![\\p{L}\\p{M}0-9'’-])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "['’]")}(?![\\p{L}\\p{M}0-9-])`, "gu");
  f.focus();
  if (isArea(f)) {
    const hits = [...f.value.matchAll(re)].reverse();
    for (const m of hits) {
      f.setSelectionRange(m.index!, m.index! + word.length);
      insert(by);
    }
    return;
  }
  const nodes: Text[] = [];
  const walk = document.createTreeWalker(f, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) nodes.push(walk.currentNode as Text);
  const sel = getSelection();
  for (const node of nodes.reverse()) {
    for (const m of [...node.data.matchAll(re)].reverse()) {
      const r = document.createRange();
      r.setStart(node, m.index!);
      r.setEnd(node, m.index! + word.length);
      sel?.removeAllRanges();
      sel?.addRange(r);
      insert(by);
    }
  }
}

/** Corrige le mot qui vient d'être fini, juste avant le curseur. */
async function fixLastWord(f: Field, typed: number) {
  let word = "", before = "";
  let apply: (by: string) => void;

  if (isArea(f)) {
    const end = f.selectionStart - typed;
    const m = f.value.slice(0, end).match(WORD);
    if (!m) return;
    word = m[0];
    const start = end - word.length;
    before = f.value.slice(0, start);
    apply = (by) => {
      if (f.value.slice(start, end) !== word || document.activeElement !== f) return;
      const caret = f.selectionStart, delta = by.length - word.length;
      f.setSelectionRange(start, end);
      insert(by);
      f.setSelectionRange(caret + delta, caret + delta);
    };
  } else {
    const sel = getSelection();
    const node = sel?.anchorNode;
    if (!sel || !(node instanceof Text)) return;
    const end = sel.anchorOffset - typed;
    const m = node.data.slice(0, Math.max(0, end)).match(WORD);
    if (!m) return;
    word = m[0];
    const start = end - word.length;
    const block = (node.parentElement?.closest("p,div,li,h1,h2,h3,blockquote,td") as HTMLElement | null) ?? f;
    const head = document.createRange();
    head.setStart(f.contains(block) ? block : f, 0);
    head.setEnd(node, start);
    before = head.toString();
    apply = (by) => {
      const s = getSelection();
      if (!s || node.data.slice(start, end) !== word || !f.contains(document.activeElement)) return;
      const caretNode = s.anchorNode, caret = s.anchorOffset, delta = by.length - word.length;
      const r = document.createRange();
      r.setStart(node, start);
      r.setEnd(node, end);
      s.removeAllRanges();
      s.addRange(r);
      insert(by);
      if (caretNode === node && node.isConnected) {
        const back = document.createRange();
        back.setStart(node, Math.min(node.data.length, caret + delta));
        s.removeAllRanges();
        s.addRange(back);
      }
    };
  }

  const w = clean(word);
  if (w !== word || w.length < 1 || /\d/.test(w)) return;
  const lower = w === w.toLowerCase();
  const capital = !lower && w === cap(w.toLowerCase());
  const first = sentenceStart(before);
  if (!lower && !(capital && first)) return; // nom propre, sigle

  const base = lower ? w : w.toLowerCase();
  let fixed = base;
  if (base.length > 1 && !ignored.has(base)) {
    const wrong = (await check([base]))[base.replace(/’/g, "'")];
    if (wrong) fixed = safeFix(base, wrong) ?? base;
  }
  if (base.includes("’")) fixed = fixed.replace(/'/g, "’");
  const by = first || capital ? cap(fixed) : fixed;
  if (by !== w) apply(by);
}

export function SpellCheck() {
  const [panel, setPanel] = useState<{ f: Field; issues: Issues } | null>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const current = useRef<Field | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const scan = async (f: Field) => {
      const words = wordsOf(textOf(f));
      const wrong = words.length ? await check(words) : {};
      if (current.current !== f) return;
      const issues = Object.entries(wrong).filter(([w]) => !ignored.has(w)) as Issues;
      setPanel(issues.length ? { f, issues } : null);
    };
    const later = (f: Field) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => scan(f), 700);
    };

    const onFocus = (e: FocusEvent) => {
      const f = field(e.target);
      if (!f) return;
      current.current = f;
      getWorker();
      later(f);
    };
    const onBlur = (e: FocusEvent) => {
      const to = e.relatedTarget as Node | null;
      if (to && (document.getElementById("mdt-spell")?.contains(to) || current.current?.contains(to))) return;
      current.current = null;
      setPanel(null);
    };
    const onInput = (e: Event) => {
      if (applying) return;
      const f = field(e.target);
      if (!f) return;
      current.current = f;
      const ie = e as InputEvent;
      if (ie.inputType === "insertText" && ie.data && END_OF_WORD.test(ie.data)) void fixLastWord(f, ie.data.length);
      else if (isArea(f) && (ie.inputType === "insertLineBreak" || ie.inputType === "insertParagraph")) void fixLastWord(f, 1);
      later(f);
    };

    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onBlur);
    document.addEventListener("input", onInput, true);
    return () => {
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onBlur);
      document.removeEventListener("input", onInput, true);
    };
  }, []);

  // La liste se place juste sous le champ, dans la page : elle pousse le contenu au lieu de le cacher
  const target = panel?.f;
  useEffect(() => {
    if (!target) return;
    const el = document.createElement("div");
    el.dataset.nospell = "";
    target.insertAdjacentElement("afterend", el);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- nœud créé hors de React, rattaché au champ
    setHost(el);
    return () => {
      el.remove();
      setHost(null);
    };
  }, [target]);

  if (!panel || !host) return null;
  const drop = (w: string) => setPanel((p) => (p && p.issues.length > 1 ? { ...p, issues: p.issues.filter(([x]) => x !== w) } : null));
  const keep = (e: React.MouseEvent) => e.preventDefault(); // le champ garde le focus

  return createPortal(
    <div
      id="mdt-spell"
      role="status"
      aria-label="Orthographe"
      onMouseDown={keep}
      className="mt-1.5 max-h-40 overflow-y-auto rounded-lg border border-line bg-panel px-3 py-2 text-[12.5px]"
    >
      <ul className="space-y-1.5">
        {panel.issues.map(([w, sugg]) => (
          <li key={w} className="flex flex-wrap items-center gap-1.5">
            <span className="text-danger underline decoration-wavy underline-offset-2">{w}</span>
            <span className="text-text-3">→</span>
            {sugg.slice(0, 3).map((s) => (
              <button key={s} type="button" tabIndex={-1} onClick={() => { replaceAll(panel.f, w, s.replace(/'/g, w.includes("’") ? "’" : "'")); drop(w); }} className="rounded-md bg-raised px-2 py-0.5 font-medium text-text hover:bg-hover">
                {s}
              </button>
            ))}
            {!sugg.length && <span className="text-text-3">aucune proposition</span>}
            <span className="ml-auto flex gap-1">
              <button type="button" tabIndex={-1} onClick={() => { ignored.add(w); drop(w); }} className="rounded-md px-2 py-0.5 text-text-3 hover:bg-hover hover:text-text">
                Ignorer
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  try {
                    const list = new Set<string>(JSON.parse(localStorage.getItem(DICT_KEY) ?? "[]"));
                    list.add(w);
                    localStorage.setItem(DICT_KEY, JSON.stringify([...list]));
                  } catch {}
                  ignored.add(w);
                  getWorker().postMessage({ type: "add", word: w.replace(/’/g, "'") });
                  drop(w);
                }}
                className="rounded-md px-2 py-0.5 text-text-3 hover:bg-hover hover:text-text"
              >
                Ajouter au dictionnaire
              </button>
            </span>
          </li>
        ))}
      </ul>
    </div>,
    host,
  );
}
