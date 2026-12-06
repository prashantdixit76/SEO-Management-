import type { ThemePreference } from "@/lib/theme";

export type AccountStatus = "Active" | "Inactive" | "Suspended" | "Invited";
export type ResetStatus = "None" | "Pending" | "Completed";
export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  loginId: string;
  status: AccountStatus;
  registered: string;
  lastLogin: string | null;
  passwordHash: string;
  salt: string;
  resetStatus: ResetStatus;
}
export interface JoinRequest {
  id: string;
  name: string;
  email: string;
  date: string;
  status: "Pending" | "Approved" | "Rejected";
  notes: string;
}
export interface PlatformActivity {
  id: string;
  text: string;
  date: string;
  kind: "Registration" | "Approval" | "Account" | "Password reset" | "Login" | "Settings";
}
export interface DemoTicket {
  id: string;
  userId: string;
  tokenHash: string;
  expires: string;
  used: boolean;
}
export interface OwnerData {
  users: PlatformUser[];
  requests: JoinRequest[];
  activities: PlatformActivity[];
  tickets: DemoTicket[];
  accountsCreated: number;
  profile: { name: string; contactEmail: string; theme: ThemePreference };
  settings: { requestNotifications: boolean; accountNotifications: boolean };
}
export interface OwnerSession {
  ownerId: "nwp-platform-owner";
  demo: true;
}
export const ownerDemo = {
  id: "nwp-platform-owner" as const,
  email: "owner@example.com",
  loginId: "owner",
  password: "OwnerDemo!2026",
};
export const regularDemo = {
  id: "nwp-original-workspace",
  email: "prashant@example.com",
  password: "WorkspaceDemo!2026",
};
export function createOwnerData(): OwnerData {
  return {
    users: [
      {
        id: regularDemo.id,
        name: "Prashant Dixit",
        email: regularDemo.email,
        loginId: "prashant",
        status: "Active",
        registered: "2026-12-01T10:00:00.000Z",
        lastLogin: null,
        passwordHash: "",
        salt: "",
        resetStatus: "None",
      },
    ],
    requests: [
      {
        id: "request-1",
        name: "Ananya Sharma",
        email: "ananya@example.com",
        date: "2026-12-06T06:00:00.000Z",
        status: "Pending",
        notes: "Independent SEO consultant requesting a personal workspace.",
      },
      {
        id: "request-2",
        name: "Rohan Mehta",
        email: "rohan@example.com",
        date: "2026-12-05T09:30:00.000Z",
        status: "Pending",
        notes: "Digital marketing specialist.",
      },
      {
        id: "request-3",
        name: "Maya Patel",
        email: "maya@example.com",
        date: "2026-12-04T12:00:00.000Z",
        status: "Rejected",
        notes: "Application not approved by the owner.",
      },
    ],
    activities: [
      {
        id: "initial-registration",
        text: "Prashant Dixit’s demo account created",
        date: "2026-12-01T10:00:00.000Z",
        kind: "Registration",
      },
    ],
    tickets: [],
    accountsCreated: 1,
    profile: { name: "Prashant Dixit", contactEmail: "owner@example.com", theme: "light" },
    settings: { requestNotifications: true, accountNotifications: true },
  };
}
export function canUseCrm(user: PlatformUser | undefined) {
  return user?.status === "Active";
}
export function isOwnerSession(session: unknown): session is OwnerSession {
  if (!session || typeof session !== "object") return false;
  return (
    "ownerId" in session &&
    session.ownerId === ownerDemo.id &&
    "demo" in session &&
    session.demo === true
  );
}
export function ownerStats(data: OwnerData, now = new Date()) {
  return {
    total: data.users.length,
    active: data.users.filter(canUseCrm).length,
    inactive: data.users.filter((u) => u.status !== "Active").length,
    pending: data.requests.filter((r) => r.status === "Pending").length,
    recent: data.users.filter(
      (u) => new Date(u.registered).getTime() >= now.getTime() - 7 * 86400000,
    ).length,
    created: data.accountsCreated,
  };
}
export function accountWorkspaceKey(userId?: string) {
  return !userId || userId === regularDemo.id
    ? "nwp-workspace-v1"
    : `nwp-user-workspace-v1:${userId}`;
}
export function emptyPersonalWorkspace<
  T extends {
    projects: unknown[];
    tasks: unknown[];
    reports: unknown[];
    vault: unknown[];
    activities: unknown[];
    readNotifications: string[];
    clearedNotifications: string[];
    profile: { name: string; email: string };
  },
>(seed: T, user: PlatformUser): T {
  return {
    ...seed,
    projects: [],
    tasks: [],
    reports: [],
    vault: [],
    activities: [],
    readNotifications: [],
    clearedNotifications: [],
    profile: { ...seed.profile, name: user.name, email: user.email },
  };
}
export function approveRequest(data: OwnerData, requestId: string, user: PlatformUser): OwnerData {
  const request = data.requests.find((r) => r.id === requestId);
  if (!request || request.status !== "Pending")
    throw new Error("Only pending requests can be approved.");
  if (data.users.some((u) => u.email.toLowerCase() === request.email.toLowerCase()))
    throw new Error("An account already exists for this email.");
  return {
    ...data,
    users: [...data.users, { ...user, status: "Invited" }],
    requests: data.requests.map((r) => (r.id === requestId ? { ...r, status: "Approved" } : r)),
    accountsCreated: data.accountsCreated + 1,
  };
}
