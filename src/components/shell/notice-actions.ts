"use server";

import { revalidatePath } from "next/cache";
import { requireMe } from "@/lib/me";
import { markRead } from "@/lib/notify";

export async function readNotice(id?: string) {
  const me = await requireMe();
  await markRead(me.username, id);
  revalidatePath("/police", "layout");
}
