import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import type { ChargeCategory, ReportStatus } from "@/lib/data";
import { REPORT_LABEL } from "@/lib/data/types";
import { cn } from "@/lib/cn";

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6">
      {back && (
        <BackLink href={back.href}>{back.label}</BackLink>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-balance">{title}</h1>
          {description && <p className="mt-1 text-[13.5px] text-text-2">{description}</p>}
        </div>
        {actions && <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Panel({
  title,
  action,
  icon: Icon,
  children,
  className,
}: {
  title?: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    // @container : dans un bloc étroit, l'icône s'efface et le titre tient sur une ligne
    <section className={cn("@container card flex flex-col", className)}>
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 pt-4 pb-3">
          <h2 className="flex max-w-full min-w-0 items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em]">
            {Icon && (
              <span className="hidden size-7 shrink-0 place-items-center rounded-lg border border-line-strong bg-raised text-text-2 @[17rem]:grid">
                <Icon aria-hidden className="size-3.5" />
              </span>
            )}
            <span className="min-w-0 truncate">{title}</span>
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

type Tone = "neutral" | "accent" | "ok" | "warn" | "danger" | "doj";

const TONES: Record<Tone, string> = {
  neutral: "bg-raised text-text-2 border-line-strong",
  accent: "bg-accent-soft text-accent-ink border-transparent",
  ok: "bg-ok-soft text-ok border-transparent",
  warn: "bg-warn-soft text-warn border-transparent",
  danger: "bg-danger-soft text-danger border-transparent",
  doj: "bg-doj-soft text-doj border-transparent",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-medium whitespace-nowrap max-sm:h-auto max-sm:min-h-6 max-sm:max-w-full max-sm:whitespace-normal",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const STATUS_TONE: Record<ReportStatus, Tone> = {
  Brouillon: "neutral",
  Soumis: "accent",
  Validé: "ok",
  Refusé: "danger",
  "Transmis DOJ Division": "doj",
  Jugé: "warn",
  Clôturé: "neutral",
};

export function StatusBadge({ status }: { status: ReportStatus }) {
  return (
    <Badge tone={STATUS_TONE[status]}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {REPORT_LABEL[status] ?? status}
    </Badge>
  );
}

const CATEGORY_TONE: Record<ChargeCategory, Tone> = {
  Contravention: "neutral",
  "Délit mineur": "warn",
  "Délit majeur": "danger",
  Crime: "danger",
};

export function CategoryBadge({ category }: { category: ChargeCategory }) {
  return <Badge tone={CATEGORY_TONE[category]}>{category}</Badge>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="my-auto px-5 py-8 text-center text-[13.5px] text-text-3">{children}</p>;
}

/** Ligne libellé / valeur des fiches. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-[13px] text-text-3">{label}</dt>
      <dd className="text-right text-[13.5px] text-text">{children ?? <span className="text-text-3">Non renseigné</span>}</dd>
    </div>
  );
}

export function Avatar({ name, size = 36, photo }: { name: string; size?: number; photo?: string }) {
  if (photo)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photo} alt="" aria-hidden style={{ width: size, height: size }} className="avatar shrink-0 rounded-full object-cover ring-1 ring-line-strong" />
    );
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className="avatar grid shrink-0 place-items-center rounded-full bg-raised font-semibold text-text-2 ring-1 ring-line-strong"
    >
      {initials}
    </span>
  );
}

/** Retour à la page parente : une pastille discrète avec sa flèche. */
export function BackLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={`group mb-4 inline-flex h-8 max-w-full items-center gap-2 rounded-full border border-line bg-panel/70 pr-3.5 pl-1 text-[13px] text-text-2 transition-[background-color,color,border-color] duration-150 hover:border-line-strong hover:bg-hover hover:text-text active:scale-[0.98] ${className ?? ""}`}
    >
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-raised">
        <ArrowLeft aria-hidden className="size-3.5" />
      </span>
      <span className="truncate">{children}</span>
    </Link>
  );
}
