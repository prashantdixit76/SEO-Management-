import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getOwnerSupabase } from "@/lib/supabase";
import type { OwnerData } from "./models";
import {
  OWNER_AUTH_EVENT,
  ownerSupabaseService,
  type VerifiedOwnerSession,
} from "./supabase-service";

interface OwnerStore {
  data: OwnerData;
  ready: boolean;
  loading: boolean;
  error: string | null;
  session: VerifiedOwnerSession | null;
  refresh: () => Promise<void>;
}

const Context = createContext<OwnerStore | null>(null);

export function OwnerProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<OwnerData>(ownerSupabaseService.emptyData);
  const [session, setSession] = useState<VerifiedOwnerSession | null>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const verified = await ownerSupabaseService.verifySession();
      setSession(verified);
      if (!verified) {
        setData(ownerSupabaseService.emptyData());
        return;
      }
      const next = await ownerSupabaseService.loadDashboard();
      setData(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load owner platform data.");
    } finally {
      setLoading(false);
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refresh();

    const client = getOwnerSupabase();
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(() => {
      void refresh();
    });

    const onOwnerAuth = () => {
      void refresh();
    };
    window.addEventListener(OWNER_AUTH_EVENT, onOwnerAuth);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener(OWNER_AUTH_EVENT, onOwnerAuth);
    };
  }, [refresh]);

  return (
    <Context.Provider value={{ data, ready, loading, error, session, refresh }}>
      {children}
    </Context.Provider>
  );
}

export function useOwner() {
  const store = useContext(Context);
  if (!store) throw new Error("OwnerProvider required");
  return store;
}
