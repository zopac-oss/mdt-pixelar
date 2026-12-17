/**
 * Adresse courte d'une photo enregistrée en data URL (photo d'agent ou de citoyen).
 * La page ne transporte plus l'image : le navigateur la charge une fois et la garde en cache.
 * Le paramètre v change dès que la photo change.
 */
export function photoSrc(kind: "agent" | "citizen", id: string, data?: string | null) {
  if (!data) return undefined;
  if (!data.startsWith("data:")) return data;
  // Empreinte rapide de toute l'image (FNV-1a)
  let h = 0x811c9dc5;
  for (let i = 0; i < data.length; i++) h = Math.imul(h ^ data.charCodeAt(i), 0x01000193);
  const v = (h >>> 0).toString(36) + data.length.toString(36);
  return `/api/photo/${kind}/${encodeURIComponent(id)}?v=${v}`;
}
