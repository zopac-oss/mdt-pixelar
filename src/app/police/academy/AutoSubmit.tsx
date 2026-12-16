"use client";

/** Liste qui s'enregistre dès qu'on change la valeur. */
export function AutoSubmitSelect({ label, name, value, options, placeholder }: { label: string; name: string; value?: string; options: readonly string[]; placeholder: string }) {
  return (
    <select
      key={value ?? ""}
      aria-label={label}
      name={name}
      defaultValue={value ?? ""}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className="h-8 rounded-md border border-line bg-raised px-2 text-[13px] outline-none focus:border-accent"
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );
}
