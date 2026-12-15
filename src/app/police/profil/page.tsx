import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ProfileView } from "@/components/ProfileView";
import Loading from "../loading";

export const metadata: Metadata = { title: "Mon profil" };

export default function MyProfilePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Me />
    </Suspense>
  );
}

async function Me() {
  const me = await getSession();
  if (!me) redirect("/connexion");
  return (
    <ProfileView
      p={{
        name: `${me.firstName} ${me.lastName}`,
        matricule: me.matricule,
        grade: me.grade,
        service: me.service,
        status: "Actif",
        accreditations: [],
        trainings: [],
        weapons: ["Pistolet de service"],
        career: [{ date: "Création du compte", text: `Entrée au ${me.service} comme ${me.grade}` }],
      }}
    />
  );
}
