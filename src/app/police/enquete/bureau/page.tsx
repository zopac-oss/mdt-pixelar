import type { Metadata } from "next";
import { User } from "lucide-react";
import { MetroTitle } from "../MetroTitle";

export const metadata: Metadata = { title: "Bureau personnel" };

export default function DeskPage() {
  return (
    <>
      <MetroTitle icon={User} title="Bureau personnel" />
      <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
        <User aria-hidden className="size-8 text-accent" />
        <p className="text-[13.5px] text-text-2">Espace de travail personnel — fonctionnalité à venir</p>
      </div>
    </>
  );
}
