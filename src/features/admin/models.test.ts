import { describe, it, expect, beforeEach } from "vitest";
import {
  createAdminData,
  adminStatistics,
  copyDefaultTargets,
  createTaskFromTemplate,
  matchesDeadline,
  adminNotifications,
} from "./models";
import { adminService } from "./services";
import { createDemoData } from "../workspace/models";
import { demoAuthService } from "../workspace/services";
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
describe("NWP admin rules", () => {
  it("uses independent admin reminder preferences across the header and notification page", () => {
    const data = createDemoData();
    const admin = createAdminData();
    data.profile.deadlines = false;
    data.profile.reports = false;
    expect(adminNotifications(data, admin.settings).length).toBeGreaterThan(0);
    admin.settings.taskReminders = false;
    expect(adminNotifications(data, admin.settings).some((n) => n.taskId)).toBe(false);
    admin.settings.deadlineReminders = false;
    admin.settings.reportReminders = false;
    expect(adminNotifications(data, admin.settings)).toHaveLength(0);
  });
  it("keeps regular and admin demo sessions separate", async () => {
    demoAuthService.enterDemo();
    expect(adminService.loadSession()).toBeNull();
    await adminService.signIn("admin@example.com", "dummy-password", false);
    expect(adminService.loadSession()?.surface).toBe("admin");
    adminService.signOut();
    expect(demoAuthService.load()?.demo).toBe(true);
    expect(adminService.loadSession()).toBeNull();
  });
  it("does not store the admin password", async () => {
    await adminService.signIn("admin@example.com", "dummy-password", true);
    expect(localStorage.getItem("nwp-admin-demo-session")).not.toContain("dummy-password");
    expect(sessionStorage.getItem("nwp-admin-demo-session")).toBeNull();
  });
  it("requires a valid email and six-character demo password", async () => {
    await expect(adminService.signIn("invalid", "dummy-password", false)).rejects.toThrow(
      "valid admin email",
    );
    await expect(adminService.signIn("admin@example.com", "short", false)).rejects.toThrow(
      "at least 6 characters",
    );
  });
  it("calculates admin statistics from shared projects tasks and documents", () => {
    const data = createDemoData();
    data.projects = [];
    data.tasks = [];
    data.vault = [];
    expect(adminStatistics(data, "2026-12-06")).toEqual({
      projects: 0,
      active: 0,
      completed: 0,
      tasks: 0,
      pending: 0,
      overdue: 0,
      completedTasks: 0,
      documents: 0,
    });
  });
  it("provides global suggestions of 60 backlinks, 5 blog posts, 5 GBP posts and 4 location pages", () => {
    expect(createAdminData().defaults).toEqual([
      { category: "Backlinks", target: 60 },
      { category: "Blog Posts", target: 5 },
      { category: "GBP Posts", target: 5 },
      { category: "Location Pages", target: 4 },
    ]);
  });
  it("global changes do not overwrite project-specific targets", () => {
    const admin = createAdminData();
    const data = createDemoData();
    const project = data.projects[0];
    if (!project) throw new Error("Missing project");
    project.targets = copyDefaultTargets(admin.defaults);
    const global = admin.defaults[0];
    if (!global) throw new Error("Missing target");
    global.target = 99;
    expect(project.targets[0]?.target).toBe(60);
  });
  it("only selected templates become independent tasks", () => {
    const admin = createAdminData();
    const data = createDemoData();
    const original = data.tasks.length;
    expect(data.tasks).toHaveLength(original);
    const template = admin.templates[0];
    if (!template) throw new Error("Missing template");
    const task = createTaskFromTemplate(
      { ...template, days: 7, priority: "High", description: "Custom default" },
      "p1",
      new Date("2026-12-06T12:00:00"),
    );
    expect(task.due).toBe("2026-12-13");
    expect(task.priority).toBe("High");
    expect(task.description).toBe("Custom default");
    template.title = "Changed template";
    expect(task.title).toBe("Website Audit");
    expect(data.tasks).toHaveLength(original);
  });
  it("deadline filters distinguish overdue unfinished tasks and upcoming tasks", () => {
    const task = createDemoData().tasks[0];
    if (!task) throw new Error("Missing task");
    expect(
      matchesDeadline({ ...task, status: "Pending", due: "2026-12-05" }, "Overdue", "2026-12-06"),
    ).toBe(true);
    expect(
      matchesDeadline({ ...task, status: "Completed", due: "2026-12-05" }, "Overdue", "2026-12-06"),
    ).toBe(false);
    expect(matchesDeadline({ ...task, due: "2026-12-13" }, "Next 7 days", "2026-12-06")).toBe(true);
    expect(matchesDeadline({ ...task, due: "2026-12-14" }, "Next 7 days", "2026-12-06")).toBe(
      false,
    );
  });
  it("persists a separate admin profile and preferences", () => {
    const admin = createAdminData();
    admin.profile.name = "Demo Administrator";
    admin.settings.theme = "dark";
    adminService.save(admin);
    expect(adminService.load().profile.name).toBe("Demo Administrator");
    expect(adminService.load().settings.theme).toBe("dark");
    expect(createDemoData().profile.name).toBe("Prashant Dixit");
  });
});
