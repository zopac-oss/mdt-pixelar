"use client";

import { useActionState } from "react";
import { PenLine } from "lucide-react";
import { SubmitButton } from "@/components/form";
import { signContract, type ContractState } from "./actions";

export function SignForm({ name }: { name: string }) {
  const [state, action] = useActionState<ContractState, FormData>(signContract, {});
  return (
    <form action={action} className="card flex flex-wrap items-center gap-4 px-5 py-4">
      <label className="flex min-w-[min(100%,16rem)] flex-1 items-start gap-3 text-[13.5px]">
        <input type="checkbox" name="accept" className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" />
        <span>
          J&apos;ai lu le contrat et je l&apos;accepte. Ma signature ({name}) se pose toute seule.
          {state.error && <span role="alert" className="mt-1 block text-[13px] text-danger">{state.error}</span>}
        </span>
      </label>
      <SubmitButton>
        <PenLine size={15} aria-hidden /> Signer mon contrat
      </SubmitButton>
    </form>
  );
}
