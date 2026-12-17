"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, RotateCw } from "lucide-react";
import logo from "../../../public/lspd.png";
import styles from "./maintenance.module.css";

/* Horloge partagée, une fois par seconde */
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;
function subscribe(fn: () => void) {
  listeners.add(fn);
  timer ??= setInterval(() => listeners.forEach((l) => l()), 1000);
  return () => {
    listeners.delete(fn);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}
const second = () => Math.floor(Date.now() / 1000);

const pad = (n: number) => String(n).padStart(2, "0");

/** Heure de retour prévue (champ « AAAA-MM-JJTHH:MM », heure de Paris comme le reste du MDT). */
function target(until?: string) {
  if (!until || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(until)) return null;
  const t = new Date(until).getTime();
  return Number.isFinite(t) ? t : null;
}

export function MaintenanceScreen({ on, message, until }: { on: boolean; message?: string; until?: string }) {
  const router = useRouter();
  const now = useSyncExternalStore(subscribe, second, () => 0);

  // Regarde toutes les 20 s si le MDT est rouvert
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => router.refresh(), 20000);
    return () => clearInterval(id);
  }, [on, router]);

  const end = target(until);
  const left = end && now ? Math.max(0, Math.floor(end / 1000) - now) : null;
  const parts = left !== null ? [Math.floor(left / 3600), Math.floor((left % 3600) / 60), left % 60] : null;
  const back = end ? new Date(end).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : until;

  return (
    <main className={styles.screen}>
      <div aria-hidden className={styles.grid} />
      <div aria-hidden className={styles.glow} />

      <div className={styles.content}>
        <div className={styles.radar} aria-hidden>
          <span className={styles.ring} />
          <span className={styles.ring} />
          <span className={styles.ring} />
          {on && <span className={styles.sweep} />}
          <Image src={logo} alt="" width={104} height={104} priority className={styles.logo} />
        </div>

        <p className={styles.chip} data-on={on}>
          <span className={styles.dot} aria-hidden />
          {on ? "Maintenance en cours" : "Service rétabli"}
        </p>

        <h1 className={styles.title}>{on ? "Le MDT revient très vite" : "Le MDT est de nouveau ouvert"}</h1>
        <p className={styles.text}>
          {on ? message || "Une mise à jour est en cours. Vos rapports, dossiers et registres sont conservés." : "La maintenance est terminée : vous pouvez reprendre votre service."}
        </p>

        {on && parts && left! > 0 && (
          <div className={styles.count} role="timer" aria-label={`Retour prévu dans ${parts[0]} h ${parts[1]} min`}>
            {[
              { v: parts[0], l: "heures" },
              { v: parts[1], l: "minutes" },
              { v: parts[2], l: "secondes" },
            ].map((p) => (
              <span key={p.l} className={styles.cell}>
                <span className="tabular">{pad(p.v)}</span>
                <small>{p.l}</small>
              </span>
            ))}
          </div>
        )}
        {on && back && <p className={styles.back}>Retour prévu {end ? `le ${back}` : `: ${back}`}</p>}

        {on ? (
          <>
            <div className={styles.bar} aria-hidden>
              <span />
            </div>
            <button type="button" onClick={() => router.refresh()} className="btn btn-ghost mt-6 h-10">
              <RotateCw size={15} aria-hidden /> Réessayer
            </button>
            <p className={styles.hint}>La page se recharge toute seule dès que le MDT rouvre.</p>
          </>
        ) : (
          <Link href="/police/dashboard" className="btn btn-primary mt-8 h-11 px-5">
            Ouvrir le MDT <ArrowRight size={16} aria-hidden />
          </Link>
        )}
      </div>

      <p className={styles.foot}>Los Santos Police Department · Mobile Data Terminal</p>
    </main>
  );
}
