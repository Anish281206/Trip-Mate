import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeNextPath } from "@/lib/validation/auth";

/**
 * Handles PKCE code exchange for Google OAuth and email confirmation links.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const errorDescription = searchParams.get("error_description");
  const nextPath = sanitizeNextPath(searchParams.get("next"));

  if (errorDescription) {
    const redirectUrl = new URL("/auth", origin);
    redirectUrl.searchParams.set("mode", "login");
    redirectUrl.searchParams.set("error", errorDescription);
    return NextResponse.redirect(redirectUrl);
  }

  if (!code) {
    const redirectUrl = new URL("/auth", origin);
    redirectUrl.searchParams.set("mode", "login");
    redirectUrl.searchParams.set(
      "error",
      "Missing authentication code. Please try signing in again."
    );
    return NextResponse.redirect(redirectUrl);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    const redirectUrl = new URL("/auth", origin);
    redirectUrl.searchParams.set("error", "Supabase is not configured.");
    return NextResponse.redirect(redirectUrl);
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    const redirectUrl = new URL("/auth", origin);
    redirectUrl.searchParams.set("mode", "login");
    redirectUrl.searchParams.set("error", error.message);
    return NextResponse.redirect(redirectUrl);
  }

  const target = new URL(nextPath, origin);
  target.searchParams.set("welcome", "1");
  return NextResponse.redirect(target);
}
