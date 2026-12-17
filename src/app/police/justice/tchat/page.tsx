import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Hash } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { requireMe } from "@/lib/me";
import { cn } from "@/lib/cn";
import Loading from "../../loading";
import { channelsFor } from "./channels";
import { canDeleteChat, channelMessages } from "./messages";
import { ChatBox } from "./ChatBox";
import { deleteMessage } from "./actions";

export const metadata: Metadata = { title: "Tchat DOJ Division" };

async function Chat({ searchParams }: Pick<PageProps<"/police/justice/tchat">, "searchParams">) {
  const [me, { canal }] = await Promise.all([requireMe(), searchParams]);
  const mine = channelsFor(me);
  if (!mine.length)
    return (
      <>
        <PageHeader title="Tchat DOJ Division" />
        <p className="card p-6 text-[14px] text-text-2">Ce tchat est réservé à la DOJ Division et aux procureurs, juges et avocats.</p>
      </>
    );
  const current = mine.find((c) => c.id === canal) ?? mine[0];
  const [messages, canDelete] = await Promise.all([channelMessages(me, current.id), canDeleteChat(me)]);

  return (
    <>
      <PageHeader title="Tchat DOJ Division" description="Les échanges entre la DOJ Division, les procureurs, les juges et les avocats. Chaque salon n'est lu que par ses membres." />
      <div className="grid gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Salons" className="flex gap-1 overflow-x-auto md:flex-col">
          {mine.map((c) => (
            <Link
              key={c.id}
              href={`?canal=${c.id}`}
              aria-current={c.id === current.id ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-start gap-2 rounded-md px-3 py-2 transition-colors duration-150",
                c.id === current.id ? "bg-accent-soft text-text" : "text-text-2 hover:bg-raised hover:text-text",
              )}
            >
              <Hash size={15} className="mt-0.5 shrink-0" aria-hidden />
              <span>
                <span className="block text-[13.5px] font-medium">{c.label}</span>
                <span className="block text-[11.5px] text-text-3 max-md:hidden">{c.hint}</span>
              </span>
            </Link>
          ))}
        </nav>
        <ChatBox key={current.id} channel={current.id} label={current.label} initial={messages} remove={canDelete ? deleteMessage : undefined} />
      </div>
    </>
  );
}

export default function ChatPage(props: PageProps<"/police/justice/tchat">) {
  return (
    <Suspense fallback={<Loading />}>
      <Chat searchParams={props.searchParams} />
    </Suspense>
  );
}
