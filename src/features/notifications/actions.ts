"use server";

import { z } from "zod";
import { runAction } from "@/lib/action";
import { markRead } from "./service";

export async function markReadAction(input: unknown) {
  return runAction(z.object({ ids: z.array(z.uuid()) }), input, (session, { ids }) => markRead(session, ids));
}
