/*
  Tests rapides des pages clés : le MDT doit répondre, et chaque page afficher son titre.
  Usage : lancer le site (npm run dev ou npm start), puis
    BASE_URL=http://localhost:3000 AUTH_SECRET=... node scripts/smoke.mjs
  Sans base de données, le site démarre vide avec le compte « 28 » (Captain).
*/
import { createHmac } from "node:crypto";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SECRET = process.env.AUTH_SECRET;
if (!SECRET) {
  console.error("AUTH_SECRET manquant (le même que celui du site).");
  process.exit(2);
}

const me = { username: "28", firstName: "Elijah", lastName: "Miller", matricule: "28", grade: "Captain", service: "LSPD", exp: Date.now() + 3_600_000 };
const body = Buffer.from(JSON.stringify(me)).toString("base64url");
const cookie = `mdt_session=${body}.${createHmac("sha256", SECRET).update(body).digest("base64url")}`;

const PAGES = [
  ["/police/dashboard", "Tableau de bord"],
  ["/police/incidents", "Incidents actifs"],
  ["/police/citizens", "Citoyens"],
  ["/police/registry/arrest-reports", "Rapports d"],
  ["/police/registry/arrest-reports/nouveau", "Nouveau rapport d"],
  ["/police/academy/rookies", "Suivi rookie"],
  ["/police/comptes", "Gestion des agents"],
  ["/police/journal", "Journal des actions"],
  ["/police/sauvegardes", "Sauvegardes"],
  ["/police/statistiques", "Statistiques"],
  ["/police/guide", "Guide du MDT"],
  ["/police/penal-code", "Code pénal"],
];

let failed = 0;
const ok = (name, pass, detail = "") => {
  console.log(`${pass ? "OK   " : "ÉCHEC"} ${name}${!pass && detail ? ` : ${detail}` : ""}`);
  if (!pass) failed++;
};

// Sans session : renvoi vers la connexion
{
  const r = await fetch(`${BASE}/police/dashboard`, { redirect: "manual" });
  ok("sans session → connexion", r.status >= 300 && r.status < 400 && (r.headers.get("location") ?? "").includes("/connexion"), String(r.status));
}
{
  const r = await fetch(`${BASE}/connexion`);
  ok("page de connexion", r.ok, String(r.status));
}
for (const [path, title] of PAGES) {
  const r = await fetch(BASE + path, { headers: { cookie } });
  const html = await r.text();
  ok(path, r.ok && html.includes(title) && !html.includes("Accès réservé"), r.ok ? (html.includes(title) ? "accès refusé" : `titre « ${title} » absent`) : String(r.status));
}
{
  const r = await fetch(`${BASE}/api/backup`);
  const j = await r.json().catch(() => ({}));
  ok("sauvegarde", r.ok && j.ok === true, String(r.status));
}
{
  const r = await fetch(`${BASE}/dict/fr.dic.gz`);
  ok("dictionnaire compressé", r.ok, String(r.status));
}

console.log(failed ? `\n${failed} test(s) en échec.` : "\nTout est bon.");
process.exit(failed ? 1 : 0);
