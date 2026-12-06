import {
  seoTemplates,
  dateOffset,
  daysUntil,
  statistics,
  getNotifications,
  type Priority,
  type WorkspaceData,
  type Task,
} from "../workspace/models";
export interface AdminSession {
  email: string;
  demo: true;
  surface: "admin";
}
export interface TaskTemplate {
  id: string;
  title: string;
  category: string;
  description: string;
  priority: Priority;
  days: number;
}
export interface AdminData {
  templates: TaskTemplate[];
  categories: string[];
  defaults: { category: string; target: number }[];
  profile: { name: string; email: string; avatar: string };
  settings: {
    name: string;
    tagline: string;
    logo: string;
    theme: "light" | "dark";
    taskReminders: boolean;
    deadlineReminders: boolean;
    reportReminders: boolean;
  };
}
export function createAdminData(): AdminData {
  return {
    templates: seoTemplates.map((title, i) => ({
      id: `template-${i}`,
      title,
      category:
        [
          "Technical SEO",
          "On-Page SEO",
          "Off-Page SEO",
          "Local SEO",
          "Content",
          "Analytics & Tracking",
          "Reporting",
          "Development",
        ][i % 8] ?? "Technical SEO",
      description: `Review and complete ${title.toLowerCase()} for this project. Document the results.`,
      priority: i % 4 === 0 ? "High" : "Medium",
      days: 7,
    })),
    categories: [
      "Technical SEO",
      "On-Page SEO",
      "Off-Page SEO",
      "Local SEO",
      "Content",
      "Analytics & Tracking",
      "Reporting",
      "Development",
    ],
    defaults: [
      { category: "Backlinks", target: 60 },
      { category: "Blog Posts", target: 5 },
      { category: "GBP Posts", target: 5 },
      { category: "Location Pages", target: 4 },
    ],
    profile: { name: "Prashant Dixit", email: "admin@example.com", avatar: "" },
    settings: {
      name: "NWP",
      tagline: "Your Complete Workspace",
      logo: "",
      theme: "light",
      taskReminders: true,
      deadlineReminders: true,
      reportReminders: true,
    },
  };
}
export function adminStatistics(data: WorkspaceData, today = dateOffset(0)) {
  return {
    ...statistics(data, today),
    completedTasks: data.tasks.filter((t) => t.status === "Completed").length,
    documents: data.vault.filter((v) => v.type === "document").length,
  };
}
export function matchesDeadline(task: Task, filter: string, today = dateOffset(0)) {
  const days = daysUntil(task.due, today);
  return (
    filter === "All deadlines" ||
    (filter === "Overdue" && days < 0 && task.status !== "Completed") ||
    (filter === "Due today" && days === 0) ||
    (filter === "Next 7 days" && days >= 0 && days <= 7)
  );
}
export function fileType(name: string) {
  return name.split(".").pop()?.toUpperCase() ?? "OTHER";
}
export function bytesFromSize(size: string) {
  const [n, unit] = size.split(" ");
  const amount = Number(n);
  return Number.isFinite(amount)
    ? amount * (unit === "MB" ? 1048576 : unit === "KB" ? 1024 : 1)
    : 0;
}
export function createTaskFromTemplate(
  template: TaskTemplate,
  projectId: string,
  base = new Date(),
): Task {
  return {
    id: crypto.randomUUID(),
    projectId,
    title: template.title,
    description: template.description,
    category: template.category,
    priority: template.priority,
    due: dateOffset(template.days, base),
    status: "Pending",
    notes: "",
    created: dateOffset(0, base),
    completed: null,
  };
}
export function copyDefaultTargets(defaults: AdminData["defaults"]) {
  return defaults.map((t) => ({ ...t }));
}
export function adminNotifications(data: WorkspaceData, settings: AdminData["settings"]) {
  return getNotifications({
    ...data,
    profile: { ...data.profile, deadlines: true, reports: true },
  }).filter((n) =>
    n.kind === "report"
      ? settings.reportReminders
      : n.taskId
        ? settings.taskReminders
        : settings.deadlineReminders,
  );
}
