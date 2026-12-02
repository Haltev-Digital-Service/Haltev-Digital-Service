"use server";

import { runAction } from "@/lib/action";
import { commentSchema } from "./schemas";
import { addComment } from "./service";

export async function addCommentAction(input: unknown) {
  return runAction(commentSchema, input, addComment);
}
