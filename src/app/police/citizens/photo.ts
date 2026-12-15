/* Réduction des photos d'identité, côté navigateur. */
const MAX = 360; // côté le plus long, en pixels (photo d'identité)

/** Réduit l'image et la convertit en JPEG léger (data URL). */
export async function shrinkPhoto(file: Blob, max = MAX, quality = 0.82): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

/** Vérifie une photo reçue par le serveur. Renvoie un message d'erreur, ou rien si elle est bonne. */
export function photoError(photo: string, limit = 250_000): string | undefined {
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo)) return "Image illisible.";
  if (photo.length > limit) return "Image trop lourde.";
}
