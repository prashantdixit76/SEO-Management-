import { webcrypto } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ownerService } from "./services";
import {
  accountWorkspaceKey,
  canUseCrm,
  createOwnerData,
  ownerDemo,
  ownerStats,
  regularDemo,
} from "./models";
import { demoAuthService, workspaceService } from "../workspace/services";
import { createDemoData } from "../workspace/models";
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal("crypto", webcrypto);
});
const account = (overrides = {}) => ({
  name: "Test User",
  email: "test@example.com",
  loginId: "test-user",
  status: "Active" as const,
  password: "MadeUpDemo!2026",
  invitation: false,
  ...overrides,
});
describe("Single-owner platform rules", () => {
  it("permits only the one sample owner, not regular users or arbitrary admins", async () => {
    await expect(
      ownerService.signIn("admin@example.com", ownerDemo.password, false),
    ).rejects.toThrow("incorrect");
    await expect(
      ownerService.signIn(regularDemo.email, regularDemo.password, false),
    ).rejects.toThrow("incorrect");
    await ownerService.signIn(ownerDemo.email, ownerDemo.password, false);
    expect(ownerService.loadSession()?.ownerId).toBe("nwp-platform-owner");
    expect(ownerService.load().users.some((u) => u.email === ownerDemo.email)).toBe(false);
  });
  it("does not allow regular account creation to claim the owner identity", async () => {
    await expect(ownerService.createUser(account({ email: ownerDemo.email }))).rejects.toThrow(
      "already in use",
    );
    await expect(ownerService.createUser(account({ loginId: "owner" }))).rejects.toThrow(
      "already in use",
    );
  });
  it("keeps regular and owner sessions independent", async () => {
    demoAuthService.enterDemo();
    expect(ownerService.loadSession()).toBeNull();
    await ownerService.signIn("owner", ownerDemo.password, true);
    ownerService.signOut();
    expect(demoAuthService.load()?.userId).toBe(regularDemo.id);
  });
  it("rejects inactive users, suspended users and deleted users at CRM login and session read", async () => {
    await ownerService.initialize();
    await demoAuthService.signIn(regularDemo.email, regularDemo.password, true);
    ownerService.setStatus(regularDemo.id, "Inactive");
    expect(demoAuthService.load()).toBeNull();
    await expect(
      demoAuthService.signIn(regularDemo.email, regularDemo.password, false),
    ).rejects.toThrow("not active");
    ownerService.setStatus(regularDemo.id, "Suspended");
    await expect(
      demoAuthService.signIn(regularDemo.email, regularDemo.password, false),
    ).rejects.toThrow("not active");
    ownerService.deleteUser(regularDemo.id);
    expect(demoAuthService.load()).toBeNull();
    await expect(
      demoAuthService.signIn(regularDemo.email, regularDemo.password, false),
    ).rejects.toThrow("incorrect");
  });
  it("does not let the preserved demo entry bypass deactivation", () => {
    ownerService.setStatus(regularDemo.id, "Inactive");
    expect(() => demoAuthService.enterDemo()).toThrow("not active");
  });
  it("requires approval before a registration request can get an account", async () => {
    ownerService.submitRequest("Applicant", "applicant@example.com", "Request access");
    expect(ownerService.load().users.some((u) => u.email === "applicant@example.com")).toBe(false);
    await expect(
      ownerService.authenticateUser("applicant@example.com", "MadeUpDemo!2026"),
    ).rejects.toThrow("incorrect");
    const request = ownerService.load().requests.find((r) => r.email === "applicant@example.com");
    if (!request) throw new Error("Missing request");
    const result = await ownerService.createUser(
      account({ name: request.name, email: request.email, invitation: true }),
      request.id,
    );
    expect(ownerService.load().requests.find((r) => r.id === request.id)?.status).toBe("Approved");
    expect(canUseCrm(ownerService.findUser(result.user.id))).toBe(false);
    if (!result.link) throw new Error("Missing invitation");
    await ownerService.recover(result.link, "MadeUpDemo!2026");
    expect((await ownerService.authenticateUser(request.email, "MadeUpDemo!2026")).id).toBe(
      result.user.id,
    );
  });
  it("rejected requests do not create accounts", () => {
    ownerService.rejectRequest("request-1");
    expect(ownerService.load().requests.find((r) => r.id === "request-1")?.status).toBe("Rejected");
    expect(ownerService.load().users).toHaveLength(1);
  });
  it("stores no plaintext password and uses one-use expiring recovery tickets", async () => {
    const { user } = await ownerService.createUser(account());
    expect(localStorage.getItem("nwp-platform-demo-v1")).not.toContain("MadeUpDemo!2026");
    const token = await ownerService.requestReset(user.id);
    expect(localStorage.getItem("nwp-platform-demo-v1")).not.toContain(token);
    await ownerService.recover(token, "AnotherDemo!2026");
    await expect(ownerService.recover(token, "AnotherDemo!2026")).rejects.toThrow(
      "invalid or expired",
    );
    expect(ownerService.findUser(user.id)?.resetStatus).toBe("Completed");
    await expect(ownerService.authenticateUser(user.email, "MadeUpDemo!2026")).rejects.toThrow(
      "incorrect",
    );
    const expired = await ownerService.requestReset(user.id);
    const data = ownerService.load();
    data.tickets = data.tickets.map((t) => ({ ...t, expires: "2026-01-01T00:00:00Z" }));
    ownerService.save(data);
    await expect(ownerService.recover(expired, "AnotherDemo!2026")).rejects.toThrow("expired");
  });
  it("password reset cannot reactivate an account suspended by the owner", async () => {
    const { user } = await ownerService.createUser(account());
    ownerService.setStatus(user.id, "Suspended");
    const token = await ownerService.requestReset(user.id);
    await ownerService.recover(token, "AnotherDemo!2026");
    expect(ownerService.findUser(user.id)?.status).toBe("Suspended");
  });
  it("isolates new CRM projects, tasks, calendar, notifications and vault while preserving old bytes", async () => {
    const old = createDemoData();
    workspaceService.save(old);
    const raw = localStorage.getItem("nwp-workspace-v1");
    const { user } = await ownerService.createUser(account());
    const personal = workspaceService.load(user.id);
    expect(personal.projects).toEqual([]);
    expect(personal.tasks).toEqual([]);
    expect(personal.reports).toEqual([]);
    expect(personal.vault).toEqual([]);
    expect(personal.activities).toEqual([]);
    expect(personal.readNotifications).toEqual([]);
    expect(personal.profile.name).toBe("Test User");
    workspaceService.save(personal, user.id);
    expect(accountWorkspaceKey(user.id)).not.toBe(accountWorkspaceKey(regularDemo.id));
    expect(localStorage.getItem("nwp-workspace-v1")).toBe(raw);
    expect(workspaceService.load(regularDemo.id).projects).toEqual(old.projects);
  });
  it("keeps owner profile independent of CRM profile", () => {
    const data = createOwnerData();
    data.profile.name = "Owner Contact";
    ownerService.save(data);
    expect(workspaceService.load().profile.name).toBe("Prashant Dixit");
  });
  it("counts six requested dashboard statistics and preserves lifetime created count after deletion", async () => {
    const data = createOwnerData();
    expect(ownerStats(data, new Date("2026-12-06T12:00:00Z"))).toEqual({
      total: 1,
      active: 1,
      inactive: 0,
      pending: 2,
      recent: 1,
      created: 1,
    });
    const { user } = await ownerService.createUser(account());
    ownerService.deleteUser(user.id);
    expect(ownerStats(ownerService.load()).total).toBe(1);
    expect(ownerStats(ownerService.load()).created).toBe(2);
  });
});
