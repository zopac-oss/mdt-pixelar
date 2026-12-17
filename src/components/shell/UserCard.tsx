import Link from "next/link";
import { LogOut } from "lucide-react";
import { getMe } from "@/lib/me";
import { signOut } from "@/app/(auth)/actions";
import { myNotices } from "@/lib/notify";
import { Bell } from "./Bell";
import { HelpLamp } from "./HelpLamp";
import { photoSrc } from "@/lib/photo";

export function UserCardSkeleton() {
  return (
    <span className="flex items-center gap-2.5 pr-2 pl-1.5">
      <span className="size-8 rounded-full bg-raised" />
      <span className="h-7 w-24 rounded bg-raised/60" />
    </span>
  );
}

/** L'agent connecté, dans la barre du haut : sa fiche et la déconnexion. */
export async function UserCard() {
  const me = await getMe();
  if (!me) return <UserCardSkeleton />;
  const initials = (me.firstName[0] ?? "") + (me.lastName[0] ?? "");
  const notices = await myNotices(me.username);
  return (
    <span className="flex items-center gap-1">
      <HelpLamp />
      <Bell items={notices.map((n) => ({ id: n.id, at: n.at, text: n.text, href: n.href, read: !!n.readAt }))} />
      <Link href="/police/profil" className="flex min-w-0 items-center gap-2.5 rounded-full py-1 pr-3 pl-1 transition-colors duration-150 hover:bg-hover">
        {me.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoSrc("agent", me.username, me.photo)} alt="" className="size-8 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-raised text-[11.5px] font-semibold text-text-2">{initials.toUpperCase()}</span>
        )}
        <span className="hidden min-w-0 leading-tight sm:block">
          <span className="block truncate text-[13px] font-medium">
            {me.firstName} {me.lastName}
          </span>
          <span className="block truncate text-[11.5px] text-text-3">
            {me.matricule} · {me.grade}
          </span>
        </span>
      </Link>
      <form action={signOut}>
        <button type="submit" aria-label="Se déconnecter" title="Se déconnecter" className="grid size-9 place-items-center rounded-full text-text-3 transition-colors duration-150 hover:bg-hover hover:text-text">
          <LogOut aria-hidden className="size-4" />
        </button>
      </form>
    </span>
  );
}
