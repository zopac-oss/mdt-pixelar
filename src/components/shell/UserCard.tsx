import Link from "next/link";
import { LogOut } from "lucide-react";
import { getMe } from "@/lib/me";
import { signOut } from "@/app/(auth)/actions";

export function UserCardSkeleton() {
  return (
    <div className="flex shrink-0 items-center gap-3 border-t border-line px-5 py-3.5">
      <span className="size-8 rounded-full bg-raised" />
      <span className="h-8 flex-1 rounded bg-raised/60" />
    </div>
  );
}

export async function UserCard() {
  const me = await getMe();
  if (!me) return <UserCardSkeleton />;
  const initials = (me.firstName[0] ?? "") + (me.lastName[0] ?? "");
  return (
    <div className="flex shrink-0 items-center gap-1 border-t border-line py-2 pr-2 pl-3">
      <Link
        href="/police/profil"
        className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-1.5 transition-colors duration-150 hover:bg-hover"
      >
        {me.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={me.photo} alt="" className="size-8 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-raised text-[12px] font-semibold text-text-2">
            {initials.toUpperCase()}
          </span>
        )}
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[13.5px] font-medium">
            {me.matricule} | {me.firstName} {me.lastName}
          </span>
          <span className="block truncate text-[12px] text-text-3">
            {me.grade} · {me.service}
          </span>
        </span>
      </Link>
      <form action={signOut}>
        <button
          type="submit"
          aria-label="Se déconnecter"
          title="Se déconnecter"
          className="grid size-9 place-items-center rounded-md text-text-3 transition-colors duration-150 hover:bg-hover hover:text-text"
        >
          <LogOut aria-hidden className="size-4" />
        </button>
      </form>
    </div>
  );
}
