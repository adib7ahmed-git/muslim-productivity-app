import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Where the link in a confirmation or password email lands. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next") ?? "/";
  // Resolve against this site, so a crafted link cannot send people elsewhere.
  const target = new URL(next, request.nextUrl.origin);
  const safe = target.origin === request.nextUrl.origin ? target : new URL("/", request.nextUrl.origin);

  const supabase = await createClient();
  if (code && supabase) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(safe);
  }
  return NextResponse.redirect(new URL("/sign-in?problem=link", request.nextUrl.origin));
}
