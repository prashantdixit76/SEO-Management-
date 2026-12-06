import { createDemoData, type WorkspaceData } from "./models";
import {
  accountWorkspaceKey,
  canUseCrm,
  emptyPersonalWorkspace,
  regularDemo,
} from "../owner/models";
import { ownerService } from "../owner/services";
const SESSION_KEY = "nwp-demo-session";
export interface DemoSession {
  email: string;
  demo: true;
  userId?: string;
}
// Replace these adapters with authenticated API calls when a real backend is connected.
export const workspaceService = {
  load(userId?: string): WorkspaceData {
    try {
      const raw = localStorage.getItem(accountWorkspaceKey(userId));
      if (raw) {
        const data = JSON.parse(raw) as WorkspaceData;
        if (Array.isArray(data.projects) && Array.isArray(data.tasks) && data.profile) return data;
      }
    } catch {
      /* fall back to the demo seed */
    }
    const user = userId ? ownerService.findUser(userId) : undefined;
    return user && userId !== regularDemo.id
      ? emptyPersonalWorkspace(createDemoData(), user)
      : createDemoData();
  },
  save(data: WorkspaceData, userId?: string) {
    localStorage.setItem(accountWorkspaceKey(userId), JSON.stringify(data));
  },
};
export const demoAuthService = {
  load(): DemoSession | null {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw) as DemoSession;
      const user = session.userId
        ? ownerService.findUser(session.userId)
        : ownerService.load().users.find((u) => u.email === session.email);
      return canUseCrm(user) && user ? { ...session, userId: user.id } : null;
    } catch {
      return null;
    }
  },
  async signIn(email: string, password: string, remember: boolean): Promise<DemoSession> {
    await new Promise((resolve) => setTimeout(resolve, 550));
    const user = await ownerService.authenticateUser(email, password);
    const session: DemoSession = { email: user.email, userId: user.id, demo: true };
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  },
  enterDemo(): DemoSession {
    if (!canUseCrm(ownerService.findUser(regularDemo.id)))
      throw new Error("This demo account is not active. Please contact the owner.");
    const session: DemoSession = { email: regularDemo.email, userId: regularDemo.id, demo: true };
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  },
  signOut() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  },
};
