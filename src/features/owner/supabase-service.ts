import { getOwnerSupabase, getCrmSupabase, setOwnerRememberPreference } from "@/lib/supabase";
import type { ThemePreference } from "@/lib/theme";
import {
  ownerCreateOrApproveUserFn,
  ownerDeleteUserFn,
  ownerLoadDashboardFn,
  ownerRejectRequestFn,
  ownerSendPasswordResetFn,
  ownerSetUserStatusFn,
  ownerUpdateSettingsFn,
  ownerUpdateUserFn,
  ownerVerifySessionFn,
  requestPasswordResetFn,
  signInWithLoginOrEmailFn,
  submitRegistrationRequestFn,
  completePasswordSetupFn,
} from "@/lib/server-fns";
import type { AccountStatus, OwnerData, PlatformUser } from "./models";

export interface VerifiedOwnerSession {
  ownerId: string;
  name: string;
  email: string;
}

export const OWNER_AUTH_EVENT = "nwp-owner-auth-change";

function emptyOwnerData(): OwnerData {
  return {
    users: [],
    requests: [],
    activities: [],
    tickets: [],
    accountsCreated: 0,
    profile: { name: "Platform Owner", contactEmail: "", theme: "system" },
    settings: { requestNotifications: true, accountNotifications: true },
  };
}

async function getOwnerToken(): Promise<string> {
  const client = getOwnerSupabase();
  const { data } = await client.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    throw new Error("Owner session expired. Please sign in again.");
  }
  return token;
}

export const ownerSupabaseService = {
  emptyData: emptyOwnerData,

  async verifySession(): Promise<VerifiedOwnerSession | null> {
    if (typeof window === "undefined") return null;
    try {
      const client = getOwnerSupabase();
      const { data } = await client.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return null;
      return await ownerVerifySessionFn({
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      try {
        await getOwnerSupabase().auth.signOut();
      } catch {
        /* ignore */
      }
      return null;
    }
  },

  async signIn(login: string, password: string, remember: boolean): Promise<VerifiedOwnerSession> {
    setOwnerRememberPreference(remember);
    const result = await signInWithLoginOrEmailFn({
      data: { login, password, surface: "owner" },
    });

    const client = getOwnerSupabase();
    const { error } = await client.auth.setSession({
      access_token: result.access_token,
      refresh_token: result.refresh_token,
    });
    if (error) {
      throw new Error(error.message);
    }

    const verified = await ownerVerifySessionFn({
      headers: { Authorization: `Bearer ${result.access_token}` },
    });
    window.dispatchEvent(new Event(OWNER_AUTH_EVENT));
    return verified;
  },

  async signOut(): Promise<void> {
    await getOwnerSupabase().auth.signOut();
    window.dispatchEvent(new Event(OWNER_AUTH_EVENT));
  },

  async loadDashboard(): Promise<OwnerData> {
    const token = await getOwnerToken();
    return await ownerLoadDashboardFn({
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async createUser(
    input: {
      name: string;
      email: string;
      loginId: string;
      status: AccountStatus;
      password: string;
      invitation: boolean;
    },
    requestId?: string,
  ): Promise<{ userId: string; invited: boolean }> {
    const token = await getOwnerToken();
    return await ownerCreateOrApproveUserFn({
      data: requestId ? { ...input, requestId } : input,
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async editUser(
    id: string,
    changes: Pick<PlatformUser, "name" | "email" | "loginId">,
  ): Promise<void> {
    const token = await getOwnerToken();
    await ownerUpdateUserFn({
      data: { userId: id, ...changes },
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async setStatus(id: string, status: AccountStatus): Promise<void> {
    const token = await getOwnerToken();
    await ownerSetUserStatusFn({
      data: { userId: id, status },
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async requestReset(userId: string): Promise<void> {
    const token = await getOwnerToken();
    await ownerSendPasswordResetFn({
      data: { userId },
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async deleteUser(id: string): Promise<void> {
    const token = await getOwnerToken();
    await ownerDeleteUserFn({
      data: { userId: id },
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async rejectRequest(id: string): Promise<void> {
    const token = await getOwnerToken();
    await ownerRejectRequestFn({
      data: { requestId: id },
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async updateSettings(patch: {
    owner_name?: string;
    contact_email?: string;
    theme?: ThemePreference;
    request_notifications?: boolean;
    account_notifications?: boolean;
  }): Promise<void> {
    const token = await getOwnerToken();
    await ownerUpdateSettingsFn({
      data: patch,
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async submitRequest(name: string, email: string, notes: string): Promise<void> {
    await submitRegistrationRequestFn({ data: { name, email, notes } });
  },

  async requestOwnerPasswordReset(email: string): Promise<void> {
    await requestPasswordResetFn({ data: { email, surface: "owner" } });
  },

  async completePasswordSetup(password: string): Promise<void> {
    const client = getCrmSupabase();
    const { data } = await client.auth.getSession();
    const token = data.session?.access_token;
    if (!token) {
      throw new Error("Your recovery or invitation link is invalid or has expired.");
    }
    await completePasswordSetupFn({
      data: { password },
      headers: { Authorization: `Bearer ${token}` },
    });
    await client.auth.signOut();
  },
};
