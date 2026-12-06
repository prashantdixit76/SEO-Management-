import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useRouterState } from "@tanstack/react-router";
import { useWorkspace } from "../workspace/store";
import { createAdminData, type AdminData, type AdminSession } from "./models";
import { adminService } from "./services";
interface AdminStore {
  admin: AdminData;
  setAdmin: React.Dispatch<React.SetStateAction<AdminData>>;
  session: AdminSession | null;
  ready: boolean;
  signIn: (email: string, password: string, remember: boolean) => Promise<void>;
  signOut: () => void;
  log: (text: string, kind: "settings" | "template" | "file", projectId?: string) => void;
}
const Context = createContext<AdminStore | null>(null);
export function AdminProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState(createAdminData);
  const [session, setSession] = useState<AdminSession | null>(null);
  const [ready, setReady] = useState(false);
  const { setData, data } = useWorkspace();
  const path = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    setAdmin(adminService.load());
    setSession(adminService.loadSession());
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        adminService.save(admin);
      } catch {
        toast.error("Admin preferences could not be saved on this device.");
      }
  }, [admin, ready]);
  useEffect(() => {
    if (!path.startsWith("/backend")) return;
    document.documentElement.classList.toggle("dark", admin.settings.theme === "dark");
  }, [path, admin.settings.theme]);
  const log: AdminStore["log"] = (text, kind, projectId = "") =>
    setData((d) => ({
      ...d,
      activities: [
        { id: crypto.randomUUID(), text, kind, projectId, date: new Date().toISOString() },
        ...d.activities,
      ].slice(0, 200),
    }));
  return (
    <Context.Provider
      value={{
        admin,
        setAdmin,
        session,
        ready,
        signIn: async (e, p, r) => setSession(await adminService.signIn(e, p, r)),
        signOut: () => {
          adminService.signOut();
          setSession(null);
        },
        log,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useAdmin() {
  const store = useContext(Context);
  if (!store) throw new Error("AdminProvider required");
  return store;
}
