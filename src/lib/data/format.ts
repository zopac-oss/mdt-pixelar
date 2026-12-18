/* Formats d'affichage. Les heures sont montrées à l'heure de Paris. */

const TZ = "Europe/Paris";
const dateFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });

/** Une date seule (AAAA-MM-JJ) n'a pas d'heure : on la lit telle quelle. */
const isDateOnly = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export function formatDate(iso: string) {
  if (!iso) return "—";
  if (isDateOnly(iso)) {
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  }
  return dateFmt.format(new Date(iso));
}
export function formatTime(iso: string) {
  return iso ? timeFmt.format(new Date(iso)) : "";
}
export function formatDateTime(iso: string) {
  return iso ? `${formatDate(iso)} à ${formatTime(iso)}` : "—";
}
export function formatMoney(n: number) {
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} $`;
}
export function ageAt(birthDate: string, nowIso: string) {
  const b = new Date(birthDate);
  const n = new Date(nowIso);
  let age = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age--;
  return age;
}

/** Titre précédé de la date (« JJ/MM/AAAA - Titre »), sauf s'il commence déjà par une date. */
export function datedTitle(title: string, iso: string) {
  const t = title.trim();
  if (!t || /^\d{2}\/\d{2}\/\d{4}/.test(t)) return t;
  return `${formatDate(iso)} - ${t}`;
}
