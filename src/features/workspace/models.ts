import type { ThemePreference } from "@/lib/theme";

export type ProjectStatus = "Not Started" | "Active" | "On Hold" | "Completed" | "Archived";
export type TaskStatus = "Pending" | "In Progress" | "Completed" | "On Hold" | "Blocked";
export type Priority = "Low" | "Medium" | "High" | "Urgent";
export interface Project {
  id: string;
  name: string;
  client: string;
  website: string;
  description: string;
  created?: string;
  start: string;
  end: string;
  status: ProjectStatus;
  notes: string;
  developer: string;
  color: string;
  initials: string;
  targets: { category: string; target: number }[];
}
export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  due: string;
  priority: Priority;
  status: TaskStatus;
  notes: string;
  created: string;
  completed: string | null;
  category: string;
}
export interface Report {
  id: string;
  projectId: string;
  due: string;
  status: "Pending" | "Completed";
  recurring: boolean;
  notes: string;
  url: string;
}
export interface VaultItem {
  id: string;
  projectId: string;
  type: "credential" | "document" | "link" | "instruction";
  name: string;
  url: string;
  username: string;
  notes: string;
  size: string;
  uploaded?: string;
  fileCategory?: string;
  filePath?: string;
  fileMimeType?: string;
}
export interface TaskTemplateItem {
  id: string;
  title: string;
  category: string;
  description: string;
  priority: Priority;
  days: number;
}
export interface Activity {
  id: string;
  text: string;
  projectId: string;
  date: string;
  kind: "task" | "project" | "report" | "file" | "settings" | "template";
}
export interface Profile {
  name: string;
  email: string;
  role: string;
  theme: ThemePreference;
  deadlines: boolean;
  reports: boolean;
  defaultPriority: Priority;
  defaultStatus: TaskStatus;
}
export interface WorkspaceData {
  projects: Project[];
  tasks: Task[];
  reports: Report[];
  vault: VaultItem[];
  activities: Activity[];
  profile: Profile;
  readNotifications: string[];
  clearedNotifications: string[];
}
export const projectStatuses: ProjectStatus[] = [
  "Not Started",
  "Active",
  "On Hold",
  "Completed",
  "Archived",
];
export const taskStatuses: TaskStatus[] = [
  "Pending",
  "In Progress",
  "Completed",
  "On Hold",
  "Blocked",
];
export const priorities: Priority[] = ["Low", "Medium", "High", "Urgent"];
export const seoTemplates = [
  "Website Audit",
  "Keyword Research",
  "Keyword Mapping",
  "Google Search Console Setup",
  "Google Analytics Setup",
  "Google Business Profile Setup",
  "Google Business Profile Optimization",
  "On-Page SEO",
  "Technical SEO",
  "Content Optimization",
  "Location Page Creation",
  "Blog Content Planning",
  "Blog Posting",
  "Backlink Creation",
  "Internal Linking",
  "Image Optimization",
  "Schema Implementation",
  "Sitemap Optimization",
  "Robots.txt Optimization",
  "Monthly SEO Reporting",
];
export function dateOffset(days: number, base = new Date()) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function daysUntil(date: string, today = dateOffset(0)) {
  return Math.round(
    (new Date(date + "T12:00:00").getTime() - new Date(today + "T12:00:00").getTime()) / 86400000,
  );
}
export function nextMonthlyDue(date: string) {
  const next = new Date(date + "T12:00:00");
  const day = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + 2);
  next.setDate(0);
  next.setDate(Math.min(day, next.getDate()));
  return dateOffset(0, next);
}
export function projectProgress(projectId: string, tasks: Task[]) {
  const list = tasks.filter((t) => t.projectId === projectId);
  return list.length
    ? Math.round((list.filter((t) => t.status === "Completed").length / list.length) * 100)
    : 0;
}
export function projectHealth(project: Project, tasks: Task[], today = dateOffset(0)) {
  if (project.status === "Completed" || project.status === "Archived") return "On track";
  if (
    project.end < today ||
    tasks.some((t) => t.projectId === project.id && t.status !== "Completed" && t.due < today)
  )
    return "Overdue";
  if (
    project.status === "On Hold" ||
    tasks.some((t) => t.projectId === project.id && t.status === "Blocked")
  )
    return "Needs attention";
  return "On track";
}
export function statistics(data: Pick<WorkspaceData, "projects" | "tasks">, today = dateOffset(0)) {
  return {
    projects: data.projects.length,
    active: data.projects.filter((p) => p.status === "Active").length,
    completed: data.projects.filter((p) => p.status === "Completed").length,
    tasks: data.tasks.length,
    pending: data.tasks.filter((t) => t.status !== "Completed").length,
    overdue: data.tasks.filter((t) => t.status !== "Completed" && t.due < today).length,
  };
}
export function createDemoData(): WorkspaceData {
  const names = [
    ["Bloom & Co.", "Bloom & Co. Lifestyle", "bloomandco.com", "BC", "rose", "Active"],
    ["Urban Nest", "Urban Nest Realty", "urbannest.in", "UN", "blue", "Active"],
    ["FitFuel", "FitFuel Nutrition", "fitfuel.co", "FF", "amber", "Active"],
    ["Northstar Dental", "Northstar Dental Clinic", "northstardental.com", "ND", "teal", "Active"],
    ["The Green Edit", "The Green Edit", "thegreenedit.com", "GE", "green", "Active"],
    ["Pixel Studio", "Pixel Creative Studio", "pixelstudio.design", "PS", "violet", "On Hold"],
    ["Luxe Interiors", "Luxe Interior Design", "luxeinteriors.in", "LI", "amber", "Completed"],
    ["Roam Coffee", "Roam Coffee Roasters", "roamcoffee.co", "RC", "rose", "Completed"],
  ];
  const projects: Project[] = names.map((n, i) => ({
    id: `p${i + 1}`,
    name: n[0] ?? "",
    client: n[1] ?? "",
    website: n[2] ?? "",
    initials: n[3] ?? "",
    color: n[4] ?? "blue",
    status: (n[5] ?? "Active") as ProjectStatus,
    description:
      [
        "Organic growth & content strategy",
        "Local SEO & lead generation",
        "E-commerce SEO optimization",
        "Local search & Google Business Profile",
        "Content strategy & technical SEO",
        "Website redesign & SEO migration",
        "On-page SEO & content optimization",
        "Brand visibility & local SEO",
      ][i] ?? "",
    created: dateOffset(-35 - i * 8),
    start: dateOffset(-35 - i * 8),
    end: dateOffset(i < 6 ? ([24, 12, 18, 8, 30, 40][i] ?? 20) : -5),
    notes: "Keep all content aligned with the brand voice. Share updates before publishing.",
    developer: "Coordinate technical changes with the website developer.",
    targets: [
      { category: "Backlinks", target: 60 },
      { category: "Blog Posts", target: 5 },
      { category: "GBP Posts", target: 5 },
    ],
  }));
  const tasks: Task[] = [];
  const counts = [12, 10, 8, 7, 6, 5, 6, 5];
  const done = [9, 5, 5, 3, 2, 1, 6, 5];
  projects.forEach((p, i) => {
    for (let j = 0; j < (counts[i] ?? 0); j++) {
      const completed = j < (done[i] ?? 0);
      const dueOffset = completed
        ? -((j % 7) + 1)
        : j === (done[i] ?? 0)
          ? i === 1
            ? -2
            : 0
          : j - (done[i] ?? 0) + 1;
      tasks.push({
        id: `t-${p.id}-${j}`,
        projectId: p.id,
        title: seoTemplates[(j + i * 2) % seoTemplates.length] ?? "SEO task",
        description:
          "Review the current performance, implement improvements, and document the results.",
        due: dateOffset(dueOffset),
        priority: j % 5 === 0 ? "Urgent" : j % 3 === 0 ? "High" : "Medium",
        status: completed
          ? "Completed"
          : i === 5
            ? "Blocked"
            : j % 2 === 0
              ? "In Progress"
              : "Pending",
        notes: "",
        created: dateOffset(-25),
        completed: completed ? dateOffset(-((j % 7) + 1)) : null,
        category: j % 2 === 0 ? "Technical SEO" : "Content",
      });
    }
  });
  return {
    projects,
    tasks,
    reports: projects.slice(0, 6).map((p, i) => ({
      id: `r${i}`,
      projectId: p.id,
      due: dateOffset(i === 0 ? 2 : i * 3 + 2),
      status: "Pending",
      recurring: true,
      notes: "Monthly organic traffic, keyword rankings and completed work.",
      url: "",
    })),
    vault: [
      {
        id: "v1",
        projectId: "p1",
        type: "credential",
        name: "WordPress admin",
        url: "https://example.com/wp-admin",
        username: "demo@example.com",
        notes: "Demonstration account only. No real password is stored.",
        size: "",
      },
      {
        id: "v2",
        projectId: "p1",
        type: "document",
        name: "Brand guidelines.pdf",
        url: "",
        username: "",
        notes: "Sample document · upload simulated",
        size: "2.4 MB",
        uploaded: dateOffset(-4),
        fileCategory: "Brand assets",
      },
      {
        id: "v3",
        projectId: "p1",
        type: "link",
        name: "Content planning sheet",
        url: "https://docs.google.com",
        username: "",
        notes: "Monthly editorial calendar",
        size: "",
      },
      {
        id: "v4",
        projectId: "p1",
        type: "instruction",
        name: "Content approval process",
        url: "",
        username: "",
        notes:
          "Send all new articles to the client for approval before publishing. Avoid promotional claims without supporting evidence.",
        size: "",
      },
    ],
    activities: [
      {
        id: "a1",
        text: "Completed Website Audit",
        projectId: "p1",
        date: new Date(Date.now() - 20 * 60000).toISOString(),
        kind: "task",
      },
      {
        id: "a2",
        text: "Updated project timeline",
        projectId: "p2",
        date: new Date(Date.now() - 70 * 60000).toISOString(),
        kind: "project",
      },
      {
        id: "a3",
        text: "Added Keyword Mapping",
        projectId: "p3",
        date: new Date(Date.now() - 120 * 60000).toISOString(),
        kind: "task",
      },
      {
        id: "a4",
        text: "Completed On-Page SEO",
        projectId: "p4",
        date: new Date(Date.now() - 210 * 60000).toISOString(),
        kind: "task",
      },
    ],
    profile: {
      name: "Prashant Dixit",
      email: "prashant@example.com",
      role: "SEO & Digital Marketing",
      theme: "light",
      deadlines: true,
      reports: true,
      defaultPriority: "Medium",
      defaultStatus: "Pending",
    },
    readNotifications: [],
    clearedNotifications: [],
  };
}
export function getNotifications(data: WorkspaceData) {
  const notifications: {
    id: string;
    title: string;
    detail: string;
    projectId: string;
    taskId?: string;
    kind: string;
  }[] = [];
  if (data.profile.deadlines) {
    data.tasks
      .filter((t) => t.status !== "Completed" && daysUntil(t.due) <= 2)
      .forEach((t) =>
        notifications.push({
          id: `task-${t.id}-${t.due}`,
          title: daysUntil(t.due) < 0 ? "Task overdue" : "Task deadline approaching",
          detail: t.title,
          projectId: t.projectId,
          taskId: t.id,
          kind: daysUntil(t.due) < 0 ? "overdue" : "upcoming",
        }),
      );
    data.projects
      .filter((p) => p.status === "Active" && daysUntil(p.end) <= 7)
      .forEach((p) =>
        notifications.push({
          id: `project-${p.id}-${p.end}`,
          title: "Project deadline approaching",
          detail: p.name,
          projectId: p.id,
          kind: "upcoming",
        }),
      );
    data.projects
      .filter((p) => projectHealth(p, data.tasks) === "Needs attention")
      .forEach((p) =>
        notifications.push({
          id: `health-${p.id}`,
          title: "Project needs attention",
          detail: p.name,
          projectId: p.id,
          kind: "attention",
        }),
      );
  }
  if (data.profile.reports)
    data.reports
      .filter((r) => r.status === "Pending" && daysUntil(r.due) <= 7)
      .forEach((r) =>
        notifications.push({
          id: `report-${r.id}-${r.due}`,
          title: "Monthly report due",
          detail: data.projects.find((p) => p.id === r.projectId)?.name ?? "Project report",
          projectId: r.projectId,
          kind: "report",
        }),
      );
  return notifications.filter((n) => !data.clearedNotifications.includes(n.id));
}
