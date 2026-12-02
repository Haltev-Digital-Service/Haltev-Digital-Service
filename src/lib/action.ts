import "server-only";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { getSession, type Session } from "./auth";
import { AppError, toAppError, type ActionResult } from "./errors";

/** Pola Server Action seragam: sesi → validasi Zod → service (cek izin) → revalidate. */
export async function runAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  handler: (session: Session, data: z.output<S>) => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const session = await getSession();
    if (!session) throw new AppError("UNAUTHENTICATED", "Sesi berakhir. Silakan masuk lagi.");

    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      const fields = Object.fromEntries(parsed.error.issues.map((i) => [i.path.join("."), i.message]));
      throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Data tidak valid.", fields);
    }

    const data = await handler(session, parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    unstable_rethrow(error);
    const appError = toAppError(error);
    return { ok: false, error: { code: appError.code, message: appError.message, fields: appError.fields } };
  }
}
