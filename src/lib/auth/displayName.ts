import type { User } from "@supabase/supabase-js";

export function resolveDisplayName(
  user: Pick<User, "email" | "phone" | "user_metadata"> | null | undefined,
  profileFullName?: string | null
): string {
  const fromProfile = profileFullName?.trim();
  if (fromProfile) return fromProfile;

  const meta = user?.user_metadata ?? {};
  if (typeof meta.full_name === "string" && meta.full_name.trim()) {
    return meta.full_name.trim();
  }
  if (typeof meta.name === "string" && meta.name.trim()) {
    return meta.name.trim();
  }
  if (user?.email) {
    const localPart = user.email.split("@")[0]?.trim();
    if (localPart) return localPart;
  }
  if (user?.phone) {
    return user.phone;
  }
  return "Traveler";
}
