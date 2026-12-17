import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Wrench } from "lucide-react";
import { maintenance } from "@/lib/service";
import { showWhen } from "@/lib/when";

export const metadata: Metadata = { title: "Maintenance" };

async function State() {
  await connection();
  const m = await maintenance(true);
  if (!m?.on)
    return (
      <div className="text-center">
        <h1 className="text-[18px] font-semibold">Le MDT est disponible</h1>
        <p className="mt-2 text-[13.5px] text-text-2">La maintenance est terminée.</p>
        <Link href="/police/dashboard" className="btn btn-primary mt-6 h-10">Ouvrir le MDT</Link>
      </div>
    );
  return (
    <div className="text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-warn/15 text-warn">
        <Wrench size={22} aria-hidden />
      </span>
      <h1 className="mt-4 text-[18px] font-semibold">MDT en maintenance</h1>
      <p className="mt-2 text-[13.5px] whitespace-pre-line text-text-2">{m.message || "Le MDT est en cours de mise à jour. Il revient très vite."}</p>
      {m.until && <p className="mt-4 text-[13px]">Retour prévu : <span className="font-medium">{showWhen(m.until)}</span></p>}
      <Link href="/maintenance" className="btn btn-ghost mt-6 h-10">Réessayer</Link>
    </div>
  );
}

export default function MaintenancePage() {
  return (
    <Suspense fallback={<p className="text-center text-[13.5px] text-text-3">Chargement…</p>}>
      <State />
    </Suspense>
  );
}
