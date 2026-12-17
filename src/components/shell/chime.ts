"use client";

/* Petit son de notification, joué par le navigateur (pas de fichier à charger). Fonctionne aussi dans la tablette en jeu. */
let ctx: AudioContext | null = null;
const SOUND_KEY = "mdt:sound";

export const soundOn = () => localStorage.getItem(SOUND_KEY) !== "off";
export const setSound = (on: boolean) => {
  localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  window.dispatchEvent(new Event(SOUND_KEY));
};
export const subscribeSound = (cb: () => void) => {
  window.addEventListener(SOUND_KEY, cb);
  return () => window.removeEventListener(SOUND_KEY, cb);
};

/** Le navigateur n'autorise le son qu'après un premier clic ou une touche : on prépare le lecteur à ce moment-là. */
export function unlockAudio() {
  const go = () => {
    ctx ??= new AudioContext();
    void ctx.resume();
  };
  window.addEventListener("pointerdown", go, { once: true });
  window.addEventListener("keydown", go, { once: true });
}

/** Deux notes courtes et douces (ré puis la). */
export function chime(force = false) {
  if (!force && !soundOn()) return;
  ctx ??= new AudioContext();
  void ctx.resume();
  const t = ctx.currentTime;
  [587.33, 880].forEach((f, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = "sine";
    o.frequency.value = f;
    const s = t + i * 0.13;
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(0.18, s + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.35);
    o.connect(g).connect(ctx!.destination);
    o.start(s);
    o.stop(s + 0.4);
  });
}
