import { z } from "zod";

/**
 * Strips spaces, hyphens, and parentheses from a phone input while preserving
 * a leading "+".
 */
export function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  return hasPlus ? `+${digits}` : digits;
}

const phoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required.")
  .transform((val) => {
    const cleaned = normalizePhone(val);
    // If user enters a 10-digit Indian mobile number without country code, prefix +91
    if (/^[6-9]\d{9}$/.test(cleaned)) {
      return `+91${cleaned}`;
    }
    return cleaned;
  })
  .refine((val) => /^\+[1-9]\d{7,14}$/.test(val), {
    message:
      "Enter a valid phone number with country code (e.g. +919876543210).",
  });

const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .email("Enter a valid email address.");

export const passwordLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required."),
});

export const emailOtpRequestSchema = z.object({
  email: emailSchema,
});

export const emailOtpVerifySchema = z.object({
  email: emailSchema,
  token: z
    .string()
    .trim()
    .regex(/^\d{6,8}$/, "Enter the 6 to 8-digit code sent to your email."),
});

export const phoneOtpRequestSchema = z.object({
  phone: phoneSchema,
});

export const phoneOtpVerifySchema = z.object({
  phone: phoneSchema,
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit SMS code sent to your phone."),
});

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be 80 characters or fewer."),
  phone: phoneSchema,
  age: z.coerce
    .number({ invalid_type_error: "Enter a valid age." })
    .int("Age must be a whole number.")
    .min(13, "You must be at least 13 years old to create an account.")
    .max(120, "Enter a valid age between 13 and 120."),
  email: emailSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long.")
    .regex(/[A-Za-z]/, "Password must include at least one letter.")
    .regex(/\d/, "Password must include at least one number."),
});

export type PasswordLoginInput = z.infer<typeof passwordLoginSchema>;
export type EmailOtpRequestInput = z.infer<typeof emailOtpRequestSchema>;
export type EmailOtpVerifyInput = z.infer<typeof emailOtpVerifySchema>;
export type PhoneOtpRequestInput = z.infer<typeof phoneOtpRequestSchema>;
export type PhoneOtpVerifyInput = z.infer<typeof phoneOtpVerifySchema>;
export type SignupInput = z.infer<typeof signupSchema>;

/**
 * Prevents open redirects by allowing only relative same-origin paths.
 */
export function sanitizeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/";
  }
  return raw;
}

/**
 * Converts Supabase Auth errors into clear, actionable user-facing messages.
 */
export function formatAuthError(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" &&
          error !== null &&
          "message" in error &&
          typeof (error as { message: unknown }).message === "string"
        ? (error as { message: string }).message
        : "Something went wrong. Please try again.";

  const lower = message.toLowerCase();

  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Please check your details and try again.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email address using the link we sent to your inbox before signing in.";
  }
  if (lower.includes("user already registered")) {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (
    lower.includes("unsupported phone provider") ||
    lower.includes("phone provider") ||
    lower.includes("sms")
  ) {
    return "Phone OTP is not enabled yet in Supabase. Configure an SMS provider (e.g. Twilio) under Authentication → Providers → Phone.";
  }
  if (
    lower.includes("provider is not enabled") ||
    lower.includes("unsupported provider")
  ) {
    return "This sign-in provider is not enabled yet in Supabase Authentication settings.";
  }
  if (lower.includes("token has expired") || lower.includes("invalid token")) {
    return "That verification code is invalid or expired. Request a new code and try again.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Too many attempts right now. Please wait a moment and try again.";
  }
  if (lower.includes("signups not allowed for otp")) {
    return "No account found for that email or phone yet. Please sign up first.";
  }

  return message;
}
