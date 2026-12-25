"use server";

import { revalidatePath } from "next/cache";
import { requireMe } from "@/lib/me";
import { deleteNotices, markRead } from "@/lib/notify";

export async function readNotice(id?: string) {
  const me = await requireMe();
  await markRead(me.username, id);
  revalidatePath("/police", "layout");
}

export async function removeNotice(id: string) {
  const me = await requireMe();
  await deleteNotices(me.username, { id });
  revalidatePath("/police", "layout");
}

/** `until` : date de la plus récente notification affichée au moment du clic. */
export async function removeAllNotices(until: string) {
  const me = await requireMe();
  await deleteNotices(me.username, { until });
  revalidatePath("/police", "layout");
}
