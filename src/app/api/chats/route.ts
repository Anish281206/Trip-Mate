import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/requireUser";

export const dynamic = "force-dynamic";

/** Lists the signed-in user's chats (RLS ensures only their own rows). */
export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { data, error } = await auth.supabase
    .from("chats")
    .select("id, title, updated_at")
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ chats: data ?? [] });
}
