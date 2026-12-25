import type { LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/ui";

/** Titre des pages Metro : le même en-tête que le reste du MDT (le compteur suit le titre, discret). */
export function MetroTitle({ title, count, description, actions }: { icon?: LucideIcon; title: string; count?: number; tone?: string; description?: string; actions?: React.ReactNode }) {
  return (
    <PageHeader
      title={title}
      description={count !== undefined ? <>{description}{description ? " · " : ""}<span className="tabular">{count}</span> au total</> : description}
      actions={actions}
    />
  );
}
