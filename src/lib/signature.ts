/* Polices proposées pour la signature des agents (documents imprimés). Utilisable côté client et serveur. */
export const SIGNATURE_FONTS = [
  { id: "dancing", label: "Élégante" },
  { id: "vibes", label: "Calligraphie" },
  { id: "allura", label: "Fine" },
  { id: "sacramento", label: "Déliée" },
  { id: "dafoe", label: "Rapide" },
  { id: "delafield", label: "Griffonnée" },
  { id: "caveat", label: "Manuscrite" },
  { id: "apple", label: "Stylo bille" },
] as const;

export type SignatureFont = (typeof SIGNATURE_FONTS)[number]["id"];
export const DEFAULT_SIGNATURE: SignatureFont = "dancing";

export const isSignatureFont = (v: unknown): v is SignatureFont => SIGNATURE_FONTS.some((f) => f.id === v);

/** La police CSS d'une signature (police par défaut si rien n'est choisi). */
export const signatureFamily = (id?: string) => `var(--font-sig-${isSignatureFont(id) ? id : DEFAULT_SIGNATURE}), cursive`;
