import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const EMAIL_LINKS: EmailOtpType[] = ["signup", "email", "recovery", "email_change", "invite", "magiclink"];

/**
 * Where the link in a confirmation or password email lands. A `code` works only in the browser
 * that asked for it. A `token_hash` works anywhere, and is sent once the email templates in
 * supabase/templates are in use.
 */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const next = searchParams.get("next") ?? "/";
  // Resolve against this site, so a crafted link cannot send people elsewhere.
  const target = URL.canParse(next, origin) ? new URL(next, origin) : null;
  const safe = target?.origin === origin ? target : new URL("/", origin);

  const supabase = await createClient();
  const code = searchParams.get("code"), token_hash = searchParams.get("token_hash");
  const type = EMAIL_LINKS.find((t) => t === searchParams.get("type"));
  if (supabase && (code || (token_hash && type))) {
    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({ token_hash: token_hash!, type: type! });
    if (!error) return NextResponse.redirect(safe);
  }
  return NextResponse.redirect(new URL(`/sign-in?problem=${safe.pathname === "/new-password" ? "reset" : "link"}`, origin));
}
