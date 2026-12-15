import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listAgents } from "@/lib/data";
import { agentProfile } from "@/lib/data/agent-view";
import { requireMe } from "@/lib/me";
import { ProfileView } from "@/components/ProfileView";
import { ProfilePhoto } from "./ProfilePhoto";
import { SignaturePicker } from "./SignaturePicker";

export const metadata: Metadata = { title: "Mon profil" };

export default async function MyProfilePage() {
  const me = await requireMe();
  const a = (await listAgents()).find((x) => x.id === me.username);
  if (!a) notFound();
  const p = agentProfile(a);
  return (
    <>
      <ProfileView p={p} avatar={<ProfilePhoto name={p.name} photo={p.photo} />} />
      <SignaturePicker name={`${me.firstName} ${me.lastName}`} current={me.signatureFont} />
    </>
  );
}
