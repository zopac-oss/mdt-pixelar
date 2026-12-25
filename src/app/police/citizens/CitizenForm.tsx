"use client";

import Link from "next/link";
import { BadgeCheck, Briefcase, Contact, House, IdCard, NotebookPen, Phone, type LucideIcon } from "lucide-react";
import { useActionState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Citizen } from "@/lib/data/types";
import { Checkbox, FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { saveCitizen, type CitizenState } from "./actions";
import { ETHNICITIES, JOBS } from "./options";
import { PhotoField } from "./PhotoField";
import { HomesField } from "./HomesField";

type Props = { citizen?: Citizen; licenses: string[]; companies?: string[]; /** Supervisor team (SPV) et Lieutenants et plus. */ canFlag?: boolean };

/** Téléphone 555-XXXXXX : préfixe et tiret posés tout seuls, tout chiffre au-delà du sixième est ignoré. */
function limitPhone(e: FormEvent<HTMLInputElement>) {
  const input = e.currentTarget;
  const digits = input.value.replace(/\D/g, "");
  // Préfixe en cours de frappe ou d'effacement : on laisse faire
  const next = digits.length < 3 && "555".startsWith(digits) ? digits : `555-${digits.replace(/^555/, "").slice(0, 6)}`;
  if (input.value !== next) input.value = next;
}

/**
 * Next.js garde les pages déjà visitées en mémoire (cacheComponents) : sans clé, revenir sur « Modifier »
 * réaffichait l'ancien formulaire, avec les cases Décédé / Most Wanted d'avant l'enregistrement,
 * et un nouvel enregistrement les effaçait. La clé repart d'un formulaire neuf à chaque ouverture.
 */
export function CitizenForm(props: Props) {
  const { bfcacheId } = useRouter();
  return <CitizenFormFields key={`${bfcacheId}-${props.citizen?.id ?? "new"}`} {...props} />;
}

function CitizenFormFields({ citizen, licenses, companies = [], canFlag = false }: Props) {
  const [state, action] = useActionState<CitizenState, FormData>(saveCitizen, {});
  const v = state.values;
  const val = (k: string, fallback?: string | number) => v?.[k] ?? (fallback === undefined ? "" : String(fallback));
  const lic = (label: string) => {
    const l = citizen?.licenses.find((x) => x.label === label);
    return l ? (l.valid ? "Valide" : "Suspendue") : "";
  };

  // Emplois courants et entreprises du registre, filtrés pendant la frappe
  const jobs = [...new Set([...companies, ...JOBS])];

  return (
    <form action={action} className="space-y-5">
      {citizen && <input type="hidden" name="id" value={citizen.id} />}
      <p className="text-[13px] text-text-3">
        Les champs marqués d&apos;un <span className="text-danger">*</span> sont obligatoires.
      </p>
      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-[calc(var(--topbar-h)+24px)] lg:self-start">
          <PhotoField initial={citizen?.photo} required />
        </aside>

        <div className="space-y-5">
          <section className="card p-5">
            <SectionTitle icon={Contact}>Identité</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Input label="Nom" name="lastName" required defaultValue={val("lastName", citizen?.lastName)} autoFocus={!citizen} />
              <Input label="Prénom" name="firstName" required defaultValue={val("firstName", citizen?.firstName)} />
              <Input label="Date de naissance" name="birthDate" type="date" required defaultValue={val("birthDate", citizen?.birthDate)} />
              <Select label="Sexe" name="sex" required defaultValue={val("sex", citizen?.sex)} options={["Homme", "Femme"]} />
              <Select label="Ethnie" name="ethnicity" required defaultValue={val("ethnicity", citizen?.ethnicity)} options={ETHNICITIES} />
            </div>
          </section>

          <section className="card p-5">
            <SectionTitle icon={BadgeCheck}>Signalement</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Input label="Taille (cm)" name="height" type="number" min={100} max={250} required placeholder="180" defaultValue={val("height", citizen?.height)} />
              <Input label="Poids (kg)" name="weight" type="number" min={30} max={300} required placeholder="80" defaultValue={val("weight", citizen?.weight)} />
              <Input label="Couleur des cheveux" name="hairColor" required defaultValue={val("hairColor", citizen?.hairColor)} />
              <Input label="Couleur des yeux" name="eyeColor" defaultValue={val("eyeColor", citizen?.eyeColor)} />
            </div>
          </section>

          <section className="card p-5">
            <SectionTitle icon={Phone}>Contact et domicile</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Téléphone" name="phone" type="tel" required inputMode="numeric" pattern="555-?[0-9]{6}" title="Format 555-123456, 6 chiffres après 555" placeholder="555-123456" onInput={limitPhone} defaultValue={val("phone", citizen?.phone) || "555-"} />
              <Input label="Adresse" name="address" defaultValue={val("address", citizen?.address)} />
            </div>
          </section>

          <section className="card p-5">
            <SectionTitle icon={House}>Lieux d&apos;habitation</SectionTitle>
            <HomesField initial={citizen?.homes} />
          </section>

          <section className="card p-5">
            <SectionTitle icon={Briefcase}>Emploi, appartenance et empreinte</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Emploi ou entreprise" name="job" list="citizen-jobs" autoComplete="off" placeholder="Tapez pour chercher (ex. Weazel News)" defaultValue={val("job", citizen?.job)} hint="Les entreprises du registre sont proposées." />
              <datalist id="citizen-jobs">
                {jobs.map((j) => (
                  <option key={j} value={j} />
                ))}
              </datalist>
              <Input label="Appartenance" name="affiliation" placeholder="Gang, organisation…" defaultValue={val("affiliation", citizen?.affiliation)} />
              <Input label="Identifiant empreinte" name="fingerprintId" maxLength={40} autoComplete="off" spellCheck={false} placeholder="Ex. #09430" defaultValue={val("fingerprintId", citizen?.fingerprintId)} />
            </div>
          </section>

          <section className="card p-5">
            <SectionTitle icon={IdCard}>Licences</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {licenses.map((l, i) => (
                <Select key={l} label={l} name={`license${i}`} allowEmpty placeholder="Aucun" defaultValue={val(`license${i}`, lic(l))} options={["Valide", "Suspendue"]} />
              ))}
            </div>
          </section>

          <section className="card p-5">
            <SectionTitle icon={NotebookPen}>Notes</SectionTitle>
            <Textarea label="Notes sur le citoyen" name="notes" defaultValue={val("notes", citizen?.notes)} placeholder="Signes distinctifs, habitudes, informations utiles…" />
            {canFlag ? (
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
                <Checkbox label="Décédé" name="deceased" defaultChecked={v ? v.deceased === "on" : !!citizen?.deceased} />
                <Checkbox label="Most Wanted" name="mostWanted" defaultChecked={v ? v.mostWanted === "on" : !!citizen?.mostWanted} />
              </div>
            ) : (
              <p className="mt-4 text-[12.5px] text-text-3">« Décédé » et « Most Wanted » sont réglés par la Supervisor team.</p>
            )}
          </section>

          <FormMessage state={state} />
          <div className="flex gap-2">
            <SubmitButton>{citizen ? "Enregistrer" : "Recenser le citoyen"}</SubmitButton>
            <Link href={citizen ? `/police/citizens/${citizen.id}` : "/police/citizens"} className="btn btn-ghost h-10">
              Annuler
            </Link>
          </div>
        </div>
      </div>
    </form>
  );
}

/** Titre de section avec la même icône ronde que les panneaux du MDT. */
function SectionTitle({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <h2 className="mb-4 flex items-center gap-2.5 text-[14.5px] font-semibold">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-line-strong bg-raised text-text-2">
        <Icon aria-hidden className="size-3.5" />
      </span>
      {children}
    </h2>
  );
}
