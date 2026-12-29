import { AuthCard, type AuthMode } from "@/components/auth/AuthCard";
import { sanitizeNextPath } from "@/lib/validation/auth";

export const metadata = {
  title: "Log in or Sign up",
};

interface AuthPageProps {
  searchParams: Promise<{
    mode?: string;
    next?: string;
    error?: string;
  }>;
}

export default async function AuthPage({ searchParams }: AuthPageProps) {
  const params = await searchParams;
  const initialMode: AuthMode = params.mode === "signup" ? "signup" : "login";
  const nextPath = sanitizeNextPath(params.next);
  const initialError = params.error?.trim() || null;

  return (
    <div className="flex flex-1 flex-col items-center justify-center py-4 sm:py-8">
      <AuthCard
        initialMode={initialMode}
        nextPath={nextPath}
        initialError={initialError}
      />
    </div>
  );
}
