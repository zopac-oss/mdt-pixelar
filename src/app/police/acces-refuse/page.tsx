import type { Metadata } from "next";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";

export const metadata: Metadata = { title: "Page fermée" };

export default function AccessDenied() {
  return (
    <div className="card mx-auto mt-10 max-w-[460px] p-8 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-raised text-text-2">
        <LockKeyhole size={22} aria-hidden />
      </span>
      <h1 className="mt-4 text-[18px] font-semibold">Page fermée à votre grade</h1>
      <p className="mt-2 text-[13.5px] text-text-2">Le commandement a fermé cette page pour votre grade. Demandez à un supérieur si vous en avez besoin.</p>
      <Link href="/police/dashboard" className="btn btn-primary mt-6 h-10">
        Retour au tableau de bord
      </Link>
    </div>
  );
}
