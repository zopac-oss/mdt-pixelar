"use client";

import Link from "next/link";
import { Crown } from "lucide-react";
import { useActionState } from "react";
import { FormMessage, Input, Select, SubmitButton } from "@/components/form";
import type { AgentProfile } from "@/lib/unit";
import { saveAgent } from "./actions";

type Lists = { grades: string[]; roles: string[]; divisions: string[]; trainings: string[]; mentoring: string[] };
type Account = { username: string; firstName: string; lastName: string; matricule: string; grade: string; service: string };

function Box({ name, value, checked, label, hint }: { name: string; value: string; checked: boolean; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer flex-wrap items-center gap-x-2.5 gap-y-1 rounded-md border border-line bg-raised px-3 py-2 text-[13.5px] transition-colors duration-150 select-none hover:border-line-strong has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
      <input type="checkbox" name={name} value={value} defaultChecked={checked} className="size-4 accent-[var(--accent)]" />
      <span className={hint ? "min-w-[9rem] flex-1" : "min-w-0 flex-1"}>{label}</span>
      {hint && <span className="text-[12px] text-text-3">{hint}</span>}
    </label>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="card p-5">
      <h2 className="text-[14.5px] font-semibold">{title}</h2>
      {hint && <p className="mt-0.5 text-[12.5px] text-text-3">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function AgentEditor({ account, profile, lists, self }: { account: Account; profile: AgentProfile; lists: Lists; self: boolean }) {
  const [state, action] = useActionState(saveAgent, {});
  const grid = "grid gap-2 sm:grid-cols-2 xl:grid-cols-3";
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="username" value={account.username} />
      <Section title="Identité et grade">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Input label="Identifiant" name="newUsername" required defaultValue={account.username} hint="Sert à se connecter" autoComplete="off" spellCheck={false} />
          <Input label="Prénom RP" name="firstName" required defaultValue={account.firstName} />
          <Input label="Nom RP" name="lastName" required defaultValue={account.lastName} />
          <Input label="Matricule" name="matricule" required defaultValue={account.matricule} />
          <Select label="Grade" name="grade" required defaultValue={account.grade} options={lists.grades} />
          <input type="hidden" name="service" value="LSPD" />
        </div>
      </Section>

      <Section title="Rôles" hint="Command Staff : gère les comptes et les agents. Procureur, Juge, Avocat : ouvrent leur espace Justice. La validation des rapports se fait par la « DOJ Division ».">
        <div className={grid}>
          {lists.roles.map((r) => (
            <Box key={r} name="roles" value={r} label={r} checked={profile.roles.includes(r)} />
          ))}
        </div>
      </Section>

      <Section title="Divisions" hint="Cochez la division, puis la couronne si l'agent en est lead ou co-lead (Commanding Officer).">
        <ul className="grid gap-2 lg:grid-cols-2">
          {lists.divisions.map((d) => (
            <li key={d} className="flex gap-2">
              <div className="flex-1">
                <Box name="divisions" value={d} label={d} checked={profile.divisions.includes(d)} />
              </div>
              <label className="flex cursor-pointer items-center gap-2 rounded-md border border-line bg-raised px-3 text-[12.5px] text-text-2 select-none hover:border-line-strong has-[:checked]:border-warn has-[:checked]:text-text" title={`Lead / co-lead · ${d}`}>
                <input type="checkbox" name="commands" value={d} defaultChecked={profile.commands.includes(d)} className="peer size-4 accent-[var(--warn)]" aria-label={`Lead ou co-lead de la ${d}`} />
                <Crown aria-hidden className="size-4 text-text-3 peer-checked:text-warn" />
              </label>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Formations validées">
        <div className={grid}>
          {lists.trainings.map((t) => (
            <Box key={t} name="trainings" value={t} label={t} checked={profile.trainings.includes(t)} />
          ))}
        </div>
      </Section>

      <Section title="Encadrement" hint="Parrains, marraines, FTO et formateurs.">
        <div className={grid}>
          {lists.mentoring.map((m) => (
            <Box key={m} name="mentoring" value={m} label={m} checked={profile.mentoring.includes(m)} />
          ))}
        </div>
      </Section>

      {!self && (
        <Section title="Statut">
          <Box name="suspended" value="on" label="Agent suspendu" hint="Perd ses rôles tant que la suspension dure" checked={!!profile.suspended} />
        </Section>
      )}

      <FormMessage state={state} />
      <div className="flex gap-2">
        <SubmitButton>Enregistrer</SubmitButton>
        <Link href="/police/comptes" className="btn btn-ghost h-10">Retour</Link>
      </div>
    </form>
  );
}
