"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatAuthError, signupSchema } from "@/lib/validation/auth";
import { useTheme } from "@/components/providers/AppProviders";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/GlassInput";
import { StatusBanner } from "@/components/ui/StatusBanner";

interface SignupFormProps {
  nextPath: string;
  onSwitchToLogin: () => void;
}

const WELCOME_STORAGE_KEY = "tripmate-welcome-name";

export function SignupForm({ nextPath, onSwitchToLogin }: SignupFormProps) {
  const router = useRouter();
  const { showWelcome } = useTheme();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  const clearFieldError = (field: string) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFieldErrors({});
    setServerError(null);

    const parsed = signupSchema.safeParse({
      fullName,
      phone,
      age,
      email,
      password,
    });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        fullName: flat.fullName?.[0] ?? "",
        phone: flat.phone?.[0] ?? "",
        age: flat.age?.[0] ?? "",
        email: flat.email?.[0] ?? "",
        password: flat.password?.[0] ?? "",
      });
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setServerError(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    setSubmitting(true);
    try {
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", nextPath);

      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: callbackUrl.toString(),
          data: {
            full_name: parsed.data.fullName,
            phone: parsed.data.phone,
            age: parsed.data.age,
          },
        },
      });

      if (error) {
        setServerError(formatAuthError(error));
        return;
      }

      // If email confirmation is disabled, user receives an active session immediately
      if (data.session && data.user) {
        try {
          window.sessionStorage.setItem(
            WELCOME_STORAGE_KEY,
            parsed.data.fullName
          );
        } catch {
          // Ignore storage error
        }
        showWelcome(parsed.data.fullName);
        router.push(nextPath);
        router.refresh();
        return;
      }

      setConfirmationEmail(parsed.data.email);
    } catch (error) {
      setServerError(formatAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmationEmail) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#007BA7]/15 text-brand-accent">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-ink-primary">
            Verify your email
          </h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            We sent a confirmation link to{" "}
            <strong className="text-ink-primary">{confirmationEmail}</strong>.
            Open it to activate your Tripmate account.
          </p>
        </div>
        <GlassButton variant="secondary" onClick={onSwitchToLogin} className="w-full">
          Back to Log in
        </GlassButton>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {serverError ? <StatusBanner tone="error">{serverError}</StatusBanner> : null}

      <GlassInput
        label="Full name"
        type="text"
        autoComplete="name"
        placeholder="Aarav Sharma"
        value={fullName}
        onChange={(e) => {
          setFullName(e.target.value);
          clearFieldError("fullName");
        }}
        error={fieldErrors.fullName}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <GlassInput
            label="Phone number"
            type="tel"
            autoComplete="tel"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              clearFieldError("phone");
            }}
            error={fieldErrors.phone}
          />
        </div>
        <div>
          <GlassInput
            label="Age"
            type="number"
            inputMode="numeric"
            min={13}
            max={120}
            placeholder="25"
            value={age}
            onChange={(e) => {
              setAge(e.target.value);
              clearFieldError("age");
            }}
            error={fieldErrors.age}
          />
        </div>
      </div>

      <GlassInput
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          clearFieldError("email");
        }}
        error={fieldErrors.email}
      />

      <div className="space-y-1.5">
        <label
          htmlFor="signup-password"
          className="block text-sm font-medium text-ink-primary"
        >
          Password
        </label>
        <div className="relative">
          <GlassInput
            id="signup-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Min 8 chars, letter and number"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearFieldError("password");
            }}
            error={fieldErrors.password}
            className="pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2 top-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:text-ink-primary"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <GlassButton type="submit" disabled={submitting} className="w-full">
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Creating account...
          </>
        ) : (
          "Create account"
        )}
      </GlassButton>

      <p className="text-center text-sm text-ink-secondary">
        Already have an account?{" "}
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="cursor-pointer font-semibold text-brand-accent hover:underline"
        >
          Log in
        </button>
      </p>
    </form>
  );
}
