import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { getServerEnv, type ServerEnv } from "./env";

export interface ProfileRow {
  id: string;
  auth_user_id: string | null;
  name: string;
  email: string;
  login_id: string;
  role_title: string;
  status: "Active" | "Inactive" | "Suspended" | "Invited" | "Deleted";
  reset_status: "None" | "Pending" | "Completed";
  last_login_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function createAdminClient(): Promise<{ admin: SupabaseClient; env: ServerEnv }> {
  const env = await getServerEnv();
  const admin = createClient(env.supabaseUrl, env.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return { admin, env };
}

export async function createAnonServerClient(): Promise<{
  client: SupabaseClient;
  env: ServerEnv;
}> {
  const env = await getServerEnv();
  const client = createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return { client, env };
}

export function extractBearerToken(authorizationHeader?: string | null): string {
  if (!authorizationHeader) {
    throw new Error("Authentication required.");
  }
  const match = /^Bearer\s+(.+)$/i.exec(authorizationHeader.trim());
  if (!match || !match[1]) {
    throw new Error("Invalid authorization header.");
  }
  return match[1].trim();
}

export async function requireVerifiedUser(
  token: string,
): Promise<{ user: User; admin: SupabaseClient; env: ServerEnv }> {
  const { admin, env } = await createAdminClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    throw new Error("Session is invalid or expired. Please sign in again.");
  }
  return { user: data.user, admin, env };
}

export async function requireOwner(token: string): Promise<{
  user: User;
  profile: ProfileRow;
  admin: SupabaseClient;
  env: ServerEnv;
}> {
  const { user, admin, env } = await requireVerifiedUser(token);
  const { data: roleRow, error: roleError } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || !roleRow || roleRow.role !== "owner") {
    throw new Error("Owner authorization required.");
  }

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("*")
    .eq("auth_user_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();

  if (profileError || !profile || profile.status !== "Active") {
    throw new Error("Owner account is not active.");
  }

  return { user, profile: profile as ProfileRow, admin, env };
}

export async function requireActiveCrmUser(token: string): Promise<{
  user: User;
  profile: ProfileRow;
  admin: SupabaseClient;
  env: ServerEnv;
}> {
  const { user, admin, env } = await requireVerifiedUser(token);
  const { data: roleRow, error: roleError } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || !roleRow || roleRow.role !== "user") {
    throw new Error("A regular active CRM user account is required.");
  }

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("*")
    .eq("auth_user_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();

  if (profileError || !profile) {
    throw new Error("User profile not found.");
  }

  if (profile.status !== "Active") {
    throw new Error("This account is not active. Please contact the platform owner.");
  }

  return { user, profile: profile as ProfileRow, admin, env };
}

export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function logPlatformActivity(
  admin: SupabaseClient,
  entry: {
    text: string;
    kind: "Registration" | "Approval" | "Account" | "Password reset" | "Login" | "Settings";
    actorUserId?: string | null;
    targetUserId?: string | null;
  },
) {
  await admin.from("platform_activity_logs").insert({
    actor_user_id: entry.actorUserId ?? null,
    target_user_id: entry.targetUserId ?? null,
    text: entry.text,
    kind: entry.kind,
  });
}
