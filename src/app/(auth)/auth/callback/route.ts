import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { safePath } from "@/lib/safe-path";
import { supabaseServer } from "@/lib/supabase/server";

// Menerima magic link (?code=) dan email undangan (?token_hash=&type=invite).
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  const supabase = await supabaseServer();

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("missing") };

  const target = error ? "/login?error=link" : safePath(params.get("next"));
  return NextResponse.redirect(new URL(target, env().NEXT_PUBLIC_APP_URL));
}
