import { describe, expect, it } from "vitest";
import {
  createDemoData,
  statistics,
  projectProgress,
  projectHealth,
  getNotifications,
  nextMonthlyDue,
} from "./models";
import { demoAuthService, workspaceService } from "./services";
import { regularDemo } from "../owner/models";
describe("NWP workspace rules", () => {
  it("schedules monthly reminders one month later and clamps short months", () => {
    expect(nextMonthlyDue("2026-12-08")).toBe("2027-01-08");
    expect(nextMonthlyDue("2027-01-31")).toBe("2027-02-28");
    expect(nextMonthlyDue("2028-01-31")).toBe("2028-02-29");
  });
  it("rejects credentials that do not belong to an approved demo account", async () => {
    await expect(demoAuthService.signIn("demo@example.com", "short", false)).rejects.toThrow(
      "incorrect",
    );
  });
  it("calculates all dashboard totals from projects and tasks", () => {
    const data = createDemoData();
    data.projects = data.projects.slice(0, 1);
    data.tasks = data.tasks.slice(0, 3);
    data.tasks = data.tasks.map((t, i) => ({
      ...t,
      status: i === 0 ? "Completed" : "Pending",
      due: "2026-12-05",
    }));
    expect(statistics(data, "2026-12-06")).toEqual({
      projects: 1,
      active: 1,
      completed: 0,
      tasks: 3,
      pending: 2,
      overdue: 2,
    });
  });
  it("calculates progress using completed tasks only", () => {
    const data = createDemoData();
    const task = data.tasks[0];
    if (!task) throw new Error("Missing seed task");
    expect(
      projectProgress("p1", [
        { ...task, status: "Completed" },
        { ...task, id: "two", status: "In Progress" },
        { ...task, id: "three", status: "Pending" },
        { ...task, id: "four", status: "Completed" },
      ]),
    ).toBe(50);
    expect(projectProgress("empty", [])).toBe(0);
  });
  it("excludes completed tasks from overdue counts", () => {
    const data = createDemoData();
    data.tasks = data.tasks.map((t) => ({ ...t, status: "Completed", due: "2026-01-01" }));
    expect(statistics(data, "2026-12-06").overdue).toBe(0);
  });
  it("uses editable targets separately for each project", () => {
    const data = createDemoData();
    const first = data.projects[0];
    const second = data.projects[1];
    if (!first || !second) throw new Error("Missing seed projects");
    const target = first.targets.find((t) => t.category === "Backlinks");
    if (!target) throw new Error("Missing target");
    target.target = 12;
    expect(second.targets.find((t) => t.category === "Backlinks")?.target).toBe(60);
    expect(first.targets.find((t) => t.category === "Blog Posts")?.target).toBe(5);
    expect(first.targets.find((t) => t.category === "GBP Posts")?.target).toBe(5);
  });
  it("stores no real password in demo vault metadata", () => {
    const data = createDemoData();
    expect(data.vault.filter((v) => v.type === "credential").every((v) => !("password" in v))).toBe(
      true,
    );
    expect(data.vault.find((v) => v.type === "credential")?.username).toBe("demo@example.com");
  });
  it("allows notifications to be cleared and suppresses disabled categories", () => {
    const data = createDemoData();
    const all = getNotifications(data);
    expect(all.length).toBeGreaterThan(0);
    data.clearedNotifications = all.map((n) => n.id);
    expect(getNotifications(data)).toHaveLength(0);
    data.clearedNotifications = [];
    data.profile.deadlines = false;
    data.profile.reports = false;
    expect(getNotifications(data)).toHaveLength(0);
  });
  it("flags a blocked project as needing attention", () => {
    const data = createDemoData();
    const project = data.projects[0];
    const task = data.tasks[0];
    if (!project || !task) throw new Error("Missing seed data");
    expect(
      projectHealth(
        { ...project, end: "2026-12-30" },
        [{ ...task, status: "Blocked", due: "2026-12-12" }],
        "2026-12-06",
      ),
    ).toBe("Needs attention");
  });
  it("does not persist sign-in passwords", async () => {
    await demoAuthService.signIn(regularDemo.email, regularDemo.password, false);
    expect(sessionStorage.getItem("nwp-demo-session")).not.toContain(regularDemo.password);
    demoAuthService.signOut();
    expect(demoAuthService.load()).toBeNull();
  });
  it("rejects unregistered login IDs", async () => {
    await expect(demoAuthService.signIn("not-an-email", "made-up-password", false)).rejects.toThrow(
      "incorrect",
    );
  });
  it("persists and restores frontend project changes", () => {
    const data = createDemoData();
    data.projects = [];
    workspaceService.save(data);
    expect(workspaceService.load().projects).toHaveLength(0);
    localStorage.removeItem("nwp-workspace-v1");
  });
});
