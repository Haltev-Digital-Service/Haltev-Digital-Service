import { z } from "zod";

const schema = z.object({
  NEXT_PUBLIC_APP_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  DATABASE_URL: z.string().min(1),
});

let cached: z.infer<typeof schema> | undefined;

export function env() {
  if (!cached) {
    const result = schema.safeParse(process.env);
    if (!result.success) {
      const names = result.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Environment belum lengkap atau tidak valid: ${names}. Lihat .env.example.`);
    }
    cached = result.data;
  }
  return cached;
}
