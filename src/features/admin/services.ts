import { createAdminData, type AdminData, type AdminSession } from "./models";
const DATA = "nwp-admin-data-v1";
const SESSION = "nwp-admin-demo-session";
export const adminService = {
  load(): AdminData {
    try {
      const raw = localStorage.getItem(DATA);
      if (raw) {
        const parsed = JSON.parse(raw) as AdminData;
        if (Array.isArray(parsed.templates) && parsed.settings && parsed.profile) return parsed;
      }
    } catch {
      /* use seed */
    }
    return createAdminData();
  },
  save(data: AdminData) {
    localStorage.setItem(DATA, JSON.stringify(data));
  },
  loadSession(): AdminSession | null {
    try {
      const raw = sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION);
      if (!raw) return null;
      const s = JSON.parse(raw) as AdminSession;
      return s.surface === "admin" && s.demo === true ? s : null;
    } catch {
      return null;
    }
  },
  async signIn(email: string, password: string, remember: boolean): Promise<AdminSession> {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new Error("Enter a valid admin email address.");
    if (password.length < 6) throw new Error("Use at least 6 characters for the demo password.");
    await new Promise((resolve) => setTimeout(resolve, 500));
    const session: AdminSession = { email, demo: true, surface: "admin" };
    sessionStorage.removeItem(SESSION);
    localStorage.removeItem(SESSION);
    (remember ? localStorage : sessionStorage).setItem(SESSION, JSON.stringify(session));
    return session;
  },
  signOut() {
    sessionStorage.removeItem(SESSION);
    localStorage.removeItem(SESSION);
  },
};
