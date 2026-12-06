import {
  approveRequest,
  canUseCrm,
  createOwnerData,
  isOwnerSession,
  ownerDemo,
  regularDemo,
  type OwnerData,
  type PlatformUser,
  type OwnerSession,
  type PlatformActivity,
  type AccountStatus,
} from "./models";
const DATA = "nwp-platform-demo-v1";
const SESSION = "nwp-owner-demo-session";
export const PLATFORM_EVENT = "nwp-platform-demo-change";
// Replace this entire browser-only prototype adapter with authenticated server operations.
// Demo credentials are public samples, never production secrets or authorization.
export async function demoDigest(value: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}
function log(data: OwnerData, text: string, kind: PlatformActivity["kind"]): OwnerData {
  return {
    ...data,
    activities: [
      { id: crypto.randomUUID(), date: new Date().toISOString(), text, kind },
      ...data.activities,
    ].slice(0, 500),
  };
}
export const ownerService = {
  load(): OwnerData {
    try {
      const raw = localStorage.getItem(DATA);
      if (raw) return JSON.parse(raw) as OwnerData;
    } catch {
      /* demo fallback */
    }
    return createOwnerData();
  },
  save(data: OwnerData) {
    localStorage.setItem(DATA, JSON.stringify(data));
    window.dispatchEvent(new Event(PLATFORM_EVENT));
  },
  async initialize() {
    const data = this.load();
    const original = data.users.find((u) => u.id === regularDemo.id);
    if (original && !original.passwordHash) {
      const salt = crypto.randomUUID();
      original.salt = salt;
      original.passwordHash = await demoDigest(`${salt}:${regularDemo.password}`);
      this.save(data);
    } else if (!localStorage.getItem(DATA)) this.save(data);
  },
  loadSession(): OwnerSession | null {
    try {
      const raw = sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION);
      const session: unknown = raw ? JSON.parse(raw) : null;
      return isOwnerSession(session) ? session : null;
    } catch {
      return null;
    }
  },
  async signIn(login: string, password: string, remember: boolean) {
    await new Promise((resolve) => setTimeout(resolve, 450));
    if (
      ![ownerDemo.email, ownerDemo.loginId].includes(login.trim().toLowerCase()) ||
      password !== ownerDemo.password
    )
      throw new Error(
        "The owner login ID or password is incorrect. Regular accounts cannot enter the owner panel.",
      );
    this.signOut();
    const session: OwnerSession = { ownerId: ownerDemo.id, demo: true };
    (remember ? localStorage : sessionStorage).setItem(SESSION, JSON.stringify(session));
    this.save(log(this.load(), "Platform owner signed in to the demo", "Login"));
    return session;
  },
  signOut() {
    localStorage.removeItem(SESSION);
    sessionStorage.removeItem(SESSION);
  },
  async authenticateUser(login: string, password: string) {
    await this.initialize();
    const data = this.load();
    const user = data.users.find(
      (u) =>
        u.email.toLowerCase() === login.trim().toLowerCase() ||
        u.loginId.toLowerCase() === login.trim().toLowerCase(),
    );
    if (
      !user ||
      !user.passwordHash ||
      (await demoDigest(`${user.salt}:${password}`)) !== user.passwordHash
    )
      throw new Error("Your login ID or password is incorrect.");
    if (!canUseCrm(user))
      throw new Error("This account is not active. Please contact the platform owner.");
    user.lastLogin = new Date().toISOString();
    this.save(log(data, `${user.name} signed in to their CRM`, "Login"));
    return user;
  },
  findUser(id: string) {
    return this.load().users.find((u) => u.id === id);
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
  ) {
    const data = this.load();
    const email = input.email.trim().toLowerCase();
    const loginId = input.loginId.trim().toLowerCase() || email;
    if (!input.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new Error("Enter a full name and valid email.");
    if (
      email === ownerDemo.email ||
      loginId === ownerDemo.loginId ||
      data.users.some((u) => u.email.toLowerCase() === email || u.loginId.toLowerCase() === loginId)
    )
      throw new Error("This email or login ID is already in use.");
    if (!input.invitation && input.password.length < 8)
      throw new Error("Use at least 8 characters for the demo password.");
    const salt = crypto.randomUUID();
    const user: PlatformUser = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      email,
      loginId,
      status: input.invitation ? "Invited" : input.status,
      registered: new Date().toISOString(),
      lastLogin: null,
      passwordHash: input.invitation ? "" : await demoDigest(`${salt}:${input.password}`),
      salt,
      resetStatus: "None",
    };
    const next = requestId
      ? approveRequest(data, requestId, user)
      : { ...data, users: [...data.users, user], accountsCreated: data.accountsCreated + 1 };
    this.save(
      log(
        next,
        requestId ? `Approved registration for ${user.name}` : `Created account for ${user.name}`,
        requestId ? "Approval" : "Registration",
      ),
    );
    const link = input.invitation || requestId ? await this.requestReset(user.id) : null;
    return { user, link };
  },
  editUser(id: string, changes: Pick<PlatformUser, "name" | "email" | "loginId">) {
    const data = this.load();
    if (!changes.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(changes.email))
      throw new Error("Enter a full name and valid email.");
    const email = changes.email.trim().toLowerCase();
    const loginId = changes.loginId.trim().toLowerCase() || email;
    if (
      email === ownerDemo.email ||
      loginId === ownerDemo.loginId ||
      data.users.some(
        (u) =>
          u.id !== id && (u.email.toLowerCase() === email || u.loginId.toLowerCase() === loginId),
      )
    )
      throw new Error("This email or login ID is already in use.");
    this.save(
      log(
        {
          ...data,
          users: data.users.map((u) =>
            u.id === id ? { ...u, name: changes.name.trim(), email, loginId } : u,
          ),
        },
        "Updated user details",
        "Account",
      ),
    );
  },
  setStatus(id: string, status: AccountStatus) {
    const data = this.load();
    const user = data.users.find((u) => u.id === id);
    if (!user) throw new Error("Account not found.");
    if (status === "Active" && !user.passwordHash)
      throw new Error("This user must complete their password invitation first.");
    this.save(
      log(
        { ...data, users: data.users.map((u) => (u.id === id ? { ...u, status } : u)) },
        `${user.name} account ${status.toLowerCase()}`,
        "Account",
      ),
    );
  },
  deleteUser(id: string) {
    const data = this.load();
    const user = data.users.find((u) => u.id === id);
    if (!user) return;
    // Preserve old workspace bytes; revoked/deleted accounts can no longer open them in the prototype.
    this.save(
      log(
        {
          ...data,
          users: data.users.filter((u) => u.id !== id),
          tickets: data.tickets.filter((t) => t.userId !== id),
        },
        `Deleted account for ${user.name}`,
        "Account",
      ),
    );
  },
  rejectRequest(id: string) {
    const data = this.load();
    const request = data.requests.find((r) => r.id === id);
    if (!request || request.status !== "Pending")
      throw new Error("Only pending requests can be rejected.");
    this.save(
      log(
        {
          ...data,
          requests: data.requests.map((r) => (r.id === id ? { ...r, status: "Rejected" } : r)),
        },
        `Rejected registration for ${request.name}`,
        "Approval",
      ),
    );
  },
  submitRequest(name: string, email: string, notes: string) {
    const data = this.load();
    email = email.trim().toLowerCase();
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new Error("Enter a name and valid email.");
    if (
      email === ownerDemo.email ||
      data.users.some((u) => u.email === email) ||
      data.requests.some((r) => r.email === email && r.status !== "Rejected")
    )
      throw new Error("An account or pending request already exists for this email.");
    this.save(
      log(
        {
          ...data,
          requests: [
            {
              id: crypto.randomUUID(),
              name: name.trim(),
              email,
              notes,
              date: new Date().toISOString(),
              status: "Pending",
            },
            ...data.requests,
          ],
        },
        `New registration request from ${name.trim()}`,
        "Registration",
      ),
    );
  },
  async requestReset(userId: string) {
    const token = crypto.randomUUID();
    const data = this.load();
    const user = data.users.find((u) => u.id === userId);
    if (!user) throw new Error("Account not found.");
    const ticket = {
      id: crypto.randomUUID(),
      userId,
      tokenHash: await demoDigest(token),
      expires: new Date(Date.now() + 86400000).toISOString(),
      used: false,
    };
    this.save(
      log(
        {
          ...data,
          tickets: [...data.tickets.filter((t) => t.userId !== userId), ticket],
          users: data.users.map((u) => (u.id === userId ? { ...u, resetStatus: "Pending" } : u)),
        },
        `Password setup/reset preview requested for ${user.name}; no email sent`,
        "Password reset",
      ),
    );
    return token;
  },
  async recover(token: string, password: string) {
    if (password.length < 8) throw new Error("Use at least 8 characters.");
    const tokenHash = await demoDigest(token);
    const data = this.load();
    const ticket = data.tickets.find(
      (t) => t.tokenHash === tokenHash && !t.used && new Date(t.expires).getTime() > Date.now(),
    );
    if (!ticket) throw new Error("This demo recovery link is invalid or expired.");
    const user = data.users.find((u) => u.id === ticket.userId);
    if (!user) throw new Error("Account no longer exists.");
    const salt = crypto.randomUUID();
    const passwordHash = await demoDigest(`${salt}:${password}`);
    this.save(
      log(
        {
          ...data,
          tickets: data.tickets.map((t) => (t.id === ticket.id ? { ...t, used: true } : t)),
          users: data.users.map((u) =>
            u.id === user.id
              ? {
                  ...u,
                  salt,
                  passwordHash,
                  resetStatus: "Completed",
                  status: u.status === "Invited" ? "Active" : u.status,
                }
              : u,
          ),
        },
        `${user.name} completed demo password setup/reset`,
        "Password reset",
      ),
    );
  },
};
