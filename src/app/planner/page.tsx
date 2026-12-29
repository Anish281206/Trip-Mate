import Link from "next/link";
import { Lock, Sparkles } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { GlassCard } from "@/components/ui/GlassCard";
import { PlannerShell } from "@/components/planner/PlannerShell";
import type { ChatSummary } from "@/types/chat";

export const metadata = {
  title: "AI Planner",
};

export const dynamic = "force-dynamic";

export default async function PlannerPage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string }>;
}) {
  const params = await searchParams;
  const initialPrompt = params.prompt?.trim() || null;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = supabase ? await supabase.auth.getUser() : { data: { user: null } };

  if (!user || !supabase) {
    const nextTarget = initialPrompt
      ? `/planner?prompt=${encodeURIComponent(initialPrompt)}`
      : "/planner";

    return (
      <div className="mx-auto max-w-lg py-8">
        <GlassCard variant="strong" className="space-y-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#007BA7] text-white shadow-[0_10px_24px_-8px_rgba(0,123,167,0.65)]">
            <Sparkles className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
              Sign in to use the AI Planner
            </h1>
            <p className="text-sm leading-relaxed text-ink-secondary">
              Your trip conversations and downloadable PDF itineraries are
              privately saved to your account.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href={`/auth?mode=login&next=${encodeURIComponent(nextTarget)}`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#007BA7] px-6 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_18px_-6px_rgba(0,123,167,0.6)] transition-colors hover:bg-[#006388]"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              Log in
            </Link>
            <Link
              href={`/auth?mode=signup&next=${encodeURIComponent(nextTarget)}`}
              className="glass-surface-subtle glass-interactive inline-flex h-11 items-center justify-center rounded-full px-6 text-sm font-semibold text-ink-primary"
            >
              Create account
            </Link>
          </div>
        </GlassCard>
      </div>
    );
  }

  const { data: chatRows } = await supabase
    .from("chats")
    .select("id, title, updated_at")
    .order("updated_at", { ascending: false })
    .limit(100);

  const chats: ChatSummary[] = (chatRows ?? []) as ChatSummary[];

  return (
    <PlannerShell
      initialChats={chats}
      initialPrompt={initialPrompt}
    />
  );
}
