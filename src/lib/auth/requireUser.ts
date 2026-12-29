import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthedContext =
  | { ok: true; supabase: SupabaseClient; user: User }
  | { ok: false; status: number; error: string };

/** Resolves the signed-in user for API routes (RLS-scoped Supabase client). */
export async function requireUser(): Promise<AuthedContext> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, status: 503, error: "Supabase is not configured." };
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, status: 401, error: "Please log in to use the AI planner." };
  }
  return { ok: true, supabase, user };
}
