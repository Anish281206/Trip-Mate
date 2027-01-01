"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Mail, Phone, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  emailOtpRequestSchema,
  emailOtpVerifySchema,
  formatAuthError,
  passwordLoginSchema,
  phoneOtpRequestSchema,
  phoneOtpVerifySchema,
} from "@/lib/validation/auth";
import { resolveDisplayName } from "@/lib/auth/displayName";
import { useTheme } from "@/components/providers/AppProviders";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/GlassInput";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { cn } from "@/lib/utils";

type LoginMethod = "password" | "email-otp" | "phone-otp";

interface LoginFormProps {
  nextPath: string;
  onSwitchToSignup: () => void;
  initialError?: string | null;
}

const WELCOME_STORAGE_KEY = "tripmate-welcome-name";

export function LoginForm({
  nextPath,
  onSwitchToSignup,
  initialError,
}: LoginFormProps) {
  const router = useRouter();
  const { showWelcome } = useTheme();

  const [method, setMethod] = useState<LoginMethod>("password");
  const [showPassword, setShowPassword] = useState(false);

  // Fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [phoneCode, setPhoneCode] = useState("");

  // OTP steps
  const [emailOtpSentTo, setEmailOtpSentTo] = useState<string | null>(null);
  const [phoneOtpSentTo, setPhoneOtpSentTo] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // UI state
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(
    initialError ?? null
  );
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendCooldown]);

  const clearFeedback = () => {
    setFieldErrors({});
    setServerError(null);
    setInfoMessage(null);
  };

  const handleMethodChange = (next: LoginMethod) => {
    setMethod(next);
    clearFeedback();
  };

  const finishLogin = async (userId: string, fallbackUser: Parameters<typeof resolveDisplayName>[0]) => {
    const supabase = createSupabaseBrowserClient();
    let profileName: string | null = null;
    if (supabase) {
      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", userId)
          .maybeSingle();
        profileName = profile?.full_name ?? null;
      } catch {
        // Fallback to user metadata
      }
    }

    const displayName = resolveDisplayName(fallbackUser, profileName);
    try {
      window.sessionStorage.setItem(WELCOME_STORAGE_KEY, displayName);
    } catch {
      // Ignore sessionStorage errors
    }
    showWelcome(displayName);
    router.push(nextPath);
    router.refresh();
  };

  const handleGoogleLogin = async () => {
    clearFeedback();
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setServerError(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    setGoogleLoading(true);
    try {
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", nextPath);

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
        },
      });
      if (error) {
        setServerError(formatAuthError(error));
        setGoogleLoading(false);
      }
    } catch (error) {
      setServerError(formatAuthError(error));
      setGoogleLoading(false);
    }
  };

  const handlePasswordSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    clearFeedback();

    const parsed = passwordLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flat.email?.[0] ?? "",
        password: flat.password?.[0] ?? "",
      });
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setServerError("Supabase is not configured yet.");
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (error || !data.user) {
        setServerError(formatAuthError(error));
        return;
      }
      await finishLogin(data.user.id, data.user);
    } catch (error) {
      setServerError(formatAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendEmailOtp = async (event?: React.FormEvent) => {
    event?.preventDefault();
    clearFeedback();

    const parsed = emailOtpRequestSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldErrors({ email: parsed.error.flatten().fieldErrors.email?.[0] ?? "" });
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setServerError("Supabase is not configured yet.");
      return;
    }

    setSubmitting(true);
    try {
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", nextPath);

      const { error } = await supabase.auth.signInWithOtp({
        email: parsed.data.email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: callbackUrl.toString(),
        },
      });
      if (error) {
        setServerError(formatAuthError(error));
        return;
      }
      setEmailOtpSentTo(parsed.data.email);
      setEmailCode("");
      setResendCooldown(45);
      setInfoMessage(
        `We sent a one-time login code to ${parsed.data.email}. Check your inbox (and spam folder).`
      );
    } catch (error) {
      setServerError(formatAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyEmailOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    clearFeedback();

    const targetEmail = emailOtpSentTo ?? email;
    const parsed = emailOtpVerifySchema.safeParse({
      email: targetEmail,
      token: emailCode,
    });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flat.email?.[0] ?? "",
        emailCode: flat.token?.[0] ?? "",
      });
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setServerError("Supabase is not configured yet.");
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: parsed.data.email,
        token: parsed.data.token,
        type: "email",
      });
      if (error || !data.user) {
        setServerError(formatAuthError(error));
        return;
      }
      await finishLogin(data.user.id, data.user);
    } catch (error) {
      setServerError(formatAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendPhoneOtp = async (event?: React.FormEvent) => {
    event?.preventDefault();
    clearFeedback();

    const parsed = phoneOtpRequestSchema.safeParse({ phone });
    if (!parsed.success) {
      setFieldErrors({ phone: parsed.error.flatten().fieldErrors.phone?.[0] ?? "" });
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setServerError("Supabase is not configured yet.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: parsed.data.phone,
        options: {
          shouldCreateUser: true,
        },
      });
      if (error) {
        setServerError(formatAuthError(error));
        return;
      }
      setPhoneOtpSentTo(parsed.data.phone);
      setPhoneCode("");
      setResendCooldown(45);
      setInfoMessage(`We sent a 6-digit SMS code to ${parsed.data.phone}.`);
    } catch (error) {
      setServerError(formatAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPhoneOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    clearFeedback();

    const targetPhone = phoneOtpSentTo ?? phone;
    const parsed = phoneOtpVerifySchema.safeParse({
      phone: targetPhone,
      token: phoneCode,
    });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        phone: flat.phone?.[0] ?? "",
        phoneCode: flat.token?.[0] ?? "",
      });
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setServerError("Supabase is not configured yet.");
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone: parsed.data.phone,
        token: parsed.data.token,
        type: "sms",
      });
      if (error || !data.user) {
        setServerError(formatAuthError(error));
        return;
      }
      await finishLogin(data.user.id, data.user);
    } catch (error) {
      setServerError(formatAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Google OAuth */}
      <GlassButton
        variant="secondary"
        className="w-full justify-center"
        onClick={handleGoogleLogin}
        disabled={googleLoading || submitting}
      >
        {googleLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
        )}
        Continue with Google
      </GlassButton>

      <div className="flex items-center gap-3 text-xs font-medium text-ink-muted">
        <span className="h-px flex-1 bg-[#007BA7]/15 dark:bg-white/12" />
        <span>or sign in with</span>
        <span className="h-px flex-1 bg-[#007BA7]/15 dark:bg-white/12" />
      </div>

      {/* Method Switcher */}
      <div
        role="tablist"
        aria-label="Login method"
        className="glass-surface-subtle grid grid-cols-3 gap-1 rounded-xl p-1"
      >
        {(
          [
            { id: "password", label: "Password", Icon: Lock },
            { id: "email-otp", label: "Email code", Icon: Mail },
            { id: "phone-otp", label: "Phone OTP", Icon: Phone },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = method === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleMethodChange(id)}
              className={cn(
                "flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors duration-150",
                active
                  ? "bg-[#007BA7] text-white"
                  : "text-ink-secondary hover:text-ink-primary"
              )}
            >
              <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:inline" strokeWidth={1.5} aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {serverError ? <StatusBanner tone="error">{serverError}</StatusBanner> : null}
      {infoMessage ? <StatusBanner tone="info">{infoMessage}</StatusBanner> : null}

      {/* Email + Password */}
      {method === "password" ? (
        <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
          <GlassInput
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
            }}
            error={fieldErrors.email}
          />

          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-ink-primary"
            >
              Password
            </label>
            <div className="relative">
              <GlassInput
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((p) => ({ ...p, password: "" }));
                  }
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

          <GlassButton
            type="submit"
            disabled={submitting || googleLoading}
            className="w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Logging in...
              </>
            ) : (
              "Log in"
            )}
          </GlassButton>
        </form>
      ) : null}

      {/* Email One-Time Code */}
      {method === "email-otp" ? (
        emailOtpSentTo ? (
          <form onSubmit={handleVerifyEmailOtp} noValidate className="space-y-4">
            <GlassInput
              label={`One-time code sent to ${emailOtpSentTo}`}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              maxLength={8}
              value={emailCode}
              onChange={(e) => {
                setEmailCode(e.target.value.replace(/\D/g, ""));
                if (fieldErrors.emailCode) {
                  setFieldErrors((p) => ({ ...p, emailCode: "" }));
                }
              }}
              error={fieldErrors.emailCode}
            />

            <GlassButton
              type="submit"
              disabled={submitting}
              className="w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Verifying...
                </>
              ) : (
                "Verify & log in"
              )}
            </GlassButton>

            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <button
                type="button"
                onClick={() => {
                  setEmailOtpSentTo(null);
                  setEmailCode("");
                  clearFeedback();
                }}
                className="cursor-pointer font-semibold text-brand-accent hover:underline"
              >
                Use another email
              </button>
              <button
                type="button"
                disabled={resendCooldown > 0 || submitting}
                onClick={() => handleSendEmailOtp()}
                className="cursor-pointer font-semibold text-brand-accent hover:underline disabled:opacity-50"
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSendEmailOtp} noValidate className="space-y-4">
            <GlassInput
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
              }}
              error={fieldErrors.email}
            />
            <GlassButton
              type="submit"
              disabled={submitting}
              className="w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Sending code...
                </>
              ) : (
                "Send email code"
              )}
            </GlassButton>
          </form>
        )
      ) : null}

      {/* Phone OTP */}
      {method === "phone-otp" ? (
        phoneOtpSentTo ? (
          <form onSubmit={handleVerifyPhoneOtp} noValidate className="space-y-4">
            <GlassInput
              label={`SMS code sent to ${phoneOtpSentTo}`}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              maxLength={6}
              value={phoneCode}
              onChange={(e) => {
                setPhoneCode(e.target.value.replace(/\D/g, ""));
                if (fieldErrors.phoneCode) {
                  setFieldErrors((p) => ({ ...p, phoneCode: "" }));
                }
              }}
              error={fieldErrors.phoneCode}
            />

            <GlassButton
              type="submit"
              disabled={submitting}
              className="w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Verifying...
                </>
              ) : (
                "Verify & log in"
              )}
            </GlassButton>

            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <button
                type="button"
                onClick={() => {
                  setPhoneOtpSentTo(null);
                  setPhoneCode("");
                  clearFeedback();
                }}
                className="cursor-pointer font-semibold text-brand-accent hover:underline"
              >
                Use another phone
              </button>
              <button
                type="button"
                disabled={resendCooldown > 0 || submitting}
                onClick={() => handleSendPhoneOtp()}
                className="cursor-pointer font-semibold text-brand-accent hover:underline disabled:opacity-50"
              >
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSendPhoneOtp} noValidate className="space-y-4">
            <GlassInput
              label="Phone number"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: "" }));
              }}
              error={fieldErrors.phone}
            />
            <p className="text-xs text-ink-muted">
              10-digit Indian numbers automatically use +91. Requires an SMS
              provider (e.g. Twilio) enabled in Supabase.
            </p>
            <GlassButton
              type="submit"
              disabled={submitting}
              className="w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Sending OTP...
                </>
              ) : (
                "Send phone OTP"
              )}
            </GlassButton>
          </form>
        )
      ) : null}

      <p className="text-center text-sm text-ink-secondary">
        New to Tripmate?{" "}
        <button
          type="button"
          onClick={onSwitchToSignup}
          className="cursor-pointer font-semibold text-brand-accent hover:underline"
        >
          Create an account
        </button>
      </p>
    </div>
  );
}
