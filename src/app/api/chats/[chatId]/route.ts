import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/requireUser";
import { renameChatSchema } from "@/lib/validation/planner";

export const dynamic = "force-dynamic";

const idSchema = z.string().uuid();

type Params = { params: Promise<{ chatId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { chatId } = await params;
  if (!idSchema.safeParse(chatId).success) {
    return NextResponse.json({ error: "Invalid chat id." }, { status: 400 });
  }
  const auth = await requireUser();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { data: chat } = await auth.supabase
    .from("chats")
    .select("id, title, updated_at")
    .eq("id", chatId)
    .maybeSingle();
  if (!chat) return NextResponse.json({ error: "Chat not found." }, { status: 404 });

  const { data: messages, error } = await auth.supabase
    .from("messages")
    .select("id, role, content, metadata, created_at")
    .eq("chat_id", chatId)
    .in("role", ["user", "assistant"])
    .order("created_at", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ chat, messages: messages ?? [] });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { chatId } = await params;
  if (!idSchema.safeParse(chatId).success) {
    return NextResponse.json({ error: "Invalid chat id." }, { status: 400 });
  }
  const auth = await requireUser();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = renameChatSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Title must be 1-100 characters." }, { status: 400 });
  }

  const { data, error } = await auth.supabase
    .from("chats")
    .update({ title: parsed.data.title })
    .eq("id", chatId)
    .select("id, title, updated_at")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Chat not found." }, { status: 404 });
  return NextResponse.json({ chat: data });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { chatId } = await params;
  if (!idSchema.safeParse(chatId).success) {
    return NextResponse.json({ error: "Invalid chat id." }, { status: 400 });
  }
  const auth = await requireUser();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { error, count } = await auth.supabase
    .from("chats")
    .delete({ count: "exact" })
    .eq("id", chatId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!count) return NextResponse.json({ error: "Chat not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
