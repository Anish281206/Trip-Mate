import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PlannerShell } from "@/components/planner/PlannerShell";
import type { AssistantMetadata, ChatMessage, ChatSummary } from "@/types/chat";

export const metadata = {
  title: "Saved Trip Chat",
};

export const dynamic = "force-dynamic";

const idSchema = z.string().uuid();

export default async function SavedPlannerChatPage({
  params,
}: {
  params: Promise<{ chatId: string }>;
}) {
  const { chatId } = await params;
  if (!idSchema.safeParse(chatId).success) {
    redirect("/planner");
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/planner");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/auth?mode=login&next=${encodeURIComponent(`/planner/${chatId}`)}`);
  }

  const [{ data: chatRows }, { data: targetChat }, { data: messageRows }] =
    await Promise.all([
      supabase
        .from("chats")
        .select("id, title, updated_at")
        .order("updated_at", { ascending: false })
        .limit(100),
      supabase
        .from("chats")
        .select("id, title, updated_at")
        .eq("id", chatId)
        .maybeSingle(),
      supabase
        .from("messages")
        .select("id, role, content, metadata, created_at")
        .eq("chat_id", chatId)
        .in("role", ["user", "assistant"])
        .order("created_at", { ascending: true }),
    ]);

  if (!targetChat) {
    redirect("/planner");
  }

  const chats: ChatSummary[] = (chatRows ?? []) as ChatSummary[];
  const initialMessages: ChatMessage[] = (messageRows ?? []).map((m) => ({
    id: m.id as string,
    role: m.role as "user" | "assistant",
    content: m.content as string,
    metadata: (m.metadata ?? {}) as AssistantMetadata,
    createdAt: m.created_at as string,
  }));

  return (
    <PlannerShell
      initialChats={chats}
      initialChatId={chatId}
      initialMessages={initialMessages}
    />
  );
}
