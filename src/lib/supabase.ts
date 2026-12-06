import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env["VITE_SUPABASE_URL"];
const supabaseAnonKey = import.meta.env["VITE_SUPABASE_ANON_KEY"];

function createSurfaceStorage(storageKey: string) {
  const persistFlagKey = `${storageKey}:persist`;

  const getStore = (): Storage | null => {
    if (typeof window === "undefined") return null;
    try {
      const mode =
        window.localStorage.getItem(persistFlagKey) ??
        window.sessionStorage.getItem(persistFlagKey);
      return mode === "local" ? window.localStorage : window.sessionStorage;
    } catch {
      return null;
    }
  };

  return {
    setRemember(remember: boolean) {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.removeItem(persistFlagKey);
        window.sessionStorage.removeItem(persistFlagKey);
        if (remember) {
          window.localStorage.setItem(persistFlagKey, "local");
          window.sessionStorage.removeItem(storageKey);
        } else {
          window.sessionStorage.setItem(persistFlagKey, "session");
          window.localStorage.removeItem(storageKey);
        }
      } catch {
        /* ignore storage errors */
      }
    },
    adapter: {
      getItem(key: string): string | null {
        if (typeof window === "undefined") return null;
        try {
          return window.sessionStorage.getItem(key) ?? window.localStorage.getItem(key);
        } catch {
          return null;
        }
      },
      setItem(key: string, value: string): void {
        if (typeof window === "undefined") return;
        const store = getStore();
        try {
          window.localStorage.removeItem(key);
          window.sessionStorage.removeItem(key);
          store?.setItem(key, value);
        } catch {
          /* ignore storage errors */
        }
      },
      removeItem(key: string): void {
        if (typeof window === "undefined") return;
        try {
          window.localStorage.removeItem(key);
          window.sessionStorage.removeItem(key);
        } catch {
          /* ignore storage errors */
        }
      },
    },
  };
}

export const CRM_STORAGE_KEY = "nwp-crm-auth";
export const OWNER_STORAGE_KEY = "nwp-owner-auth";

const crmStorage = createSurfaceStorage(CRM_STORAGE_KEY);
const ownerStorage = createSurfaceStorage(OWNER_STORAGE_KEY);

export function setCrmRememberPreference(remember: boolean) {
  crmStorage.setRemember(remember);
}

export function setOwnerRememberPreference(remember: boolean) {
  ownerStorage.setRemember(remember);
}

function makeClient(
  storageKey: string,
  storage: ReturnType<typeof createSurfaceStorage>["adapter"],
  detectSessionInUrl: boolean,
): SupabaseClient {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Check your .env.local configuration.",
    );
  }
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storageKey,
      storage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl,
      flowType: "pkce",
    },
  });
}

let crmClient: SupabaseClient | null = null;
let ownerClient: SupabaseClient | null = null;

export function getCrmSupabase(): SupabaseClient {
  if (!crmClient) {
    crmClient = makeClient(CRM_STORAGE_KEY, crmStorage.adapter, true);
  }
  return crmClient;
}

export function getOwnerSupabase(): SupabaseClient {
  if (!ownerClient) {
    ownerClient = makeClient(OWNER_STORAGE_KEY, ownerStorage.adapter, false);
  }
  return ownerClient;
}
