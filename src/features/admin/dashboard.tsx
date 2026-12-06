import { Link } from "@tanstack/react-router";
import {
  FolderKanban,
  CirclePlay,
  CircleCheck,
  ListTodo,
  Clock3,
  TriangleAlert,
  Files,
  ArrowUpRight,
  Plus,
  Activity,
  Database,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "../workspace/store";
import { PageHeading, Badge, ProjectIcon, Progress } from "../workspace/shared";
import { projectStatuses, priorities } from "../workspace/models";
import { adminStatistics, bytesFromSize } from "./models";
import { useAdmin } from "./store";
export function AdminDashboard() {
  const { data } = useWorkspace();
  const { admin } = useAdmin();
  const stats = adminStatistics(data);
  const cards = [
    {
      title: "Total Projects",
      value: stats.projects,
      icon: FolderKanban,
      detail: "All application projects",
    },
    {
      title: "Active Projects",
      value: stats.active,
      icon: CirclePlay,
      detail: "Work currently in progress",
    },
    {
      title: "Completed Projects",
      value: stats.completed,
      icon: CircleCheck,
      detail: "Successfully delivered",
    },
    { title: "Total Tasks", value: stats.tasks, icon: ListTodo, detail: "Across all projects" },
    { title: "Pending Tasks", value: stats.pending, icon: Clock3, detail: "All unfinished tasks" },
    {
      title: "Completed Tasks",
      value: stats.completedTasks,
      icon: CircleCheck,
      detail: `${stats.tasks ? Math.round((stats.completedTasks / stats.tasks) * 100) : 0}% completion rate`,
    },
    {
      title: "Overdue Tasks",
      value: stats.overdue,
      icon: TriangleAlert,
      detail: "Need your attention",
    },
    { title: "Stored Documents", value: stats.documents, icon: Files, detail: "Demo file records" },
  ];
  const distribution = projectStatuses.map((s) => ({
    status: s,
    count: data.projects.filter((p) => p.status === s).length,
  }));
  const priorityCounts = priorities.map((p) => ({
    priority: p,
    count: data.tasks.filter((t) => t.priority === p).length,
  }));
  const max = Math.max(1, ...priorityCounts.map((p) => p.count));
  const colors = [
    "var(--teal)",
    "var(--primary)",
    "var(--warning)",
    "var(--success)",
    "var(--muted-foreground)",
  ];
  const circumference = 2 * Math.PI * 48;
  const documents = data.vault.filter((v) => v.type === "document");
  const bytes = documents.reduce((sum, v) => sum + bytesFromSize(v.size), 0);
  return (
    <>
      <PageHeading title="Dashboard" description="A complete picture of your NWP application.">
        <Button variant="outline" className="subtle-button" asChild>
          <Link to="/backend/activity-logs">
            <Activity />
            Activity logs
          </Link>
        </Button>
        <Button className="subtle-button" asChild>
          <Link to="/backend/projects" search={{ create: true }}>
            <Plus />
            New project
          </Link>
        </Button>
      </PageHeading>
      <div className="admin-stats">
        {cards.map((c) => (
          <div className="admin-stat" key={c.title}>
            <div className="stat-top">
              <span>{c.title}</span>
              <c.icon className={c.title === "Overdue Tasks" ? "text-danger" : "admin-stat-icon"} />
            </div>
            <div className={`stat-value ${c.title === "Overdue Tasks" ? "text-danger" : ""}`}>
              {String(c.value).padStart(2, "0")}
            </div>
            <div className="stat-bottom">{c.detail}</div>
          </div>
        ))}
      </div>
      <div className="admin-charts">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Project distribution</h2>
              <p>Status across your application</p>
            </div>
            <Link className="text-link" to="/backend/projects">
              All projects
              <ArrowUpRight />
            </Link>
          </div>
          <div className="admin-distribution">
            <div className="health-ring">
              <svg viewBox="0 0 120 120" aria-label="Project status distribution">
                <circle className="ring-back" cx="60" cy="60" r="48" strokeWidth="12" fill="none" />
                {distribution.map((d, i) => (
                  <circle
                    key={d.status}
                    cx="60"
                    cy="60"
                    r="48"
                    strokeWidth="12"
                    fill="none"
                    stroke={colors[i]}
                    strokeDasharray={`${(d.count / (data.projects.length || 1)) * circumference} ${circumference}`}
                    strokeDashoffset={
                      (-distribution.slice(0, i).reduce((a, b) => a + b.count, 0) /
                        (data.projects.length || 1)) *
                      circumference
                    }
                  />
                ))}
              </svg>
              <div className="health-ring-center">
                <strong>{data.projects.length}</strong>
                <span>Total projects</span>
              </div>
            </div>
            <div className="admin-chart-legend">
              {distribution.map((d) => (
                <div className="legend-row" key={d.status}>
                  <span>
                    <span className={`admin-dot ${d.status.toLowerCase().replaceAll(" ", "-")}`} />
                    {d.status}
                  </span>
                  <strong>{d.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Tasks by priority</h2>
              <p>Where your work needs attention</p>
            </div>
            <Link className="text-link" to="/backend/tasks">
              All tasks
              <ArrowUpRight />
            </Link>
          </div>
          <div className="admin-priority-chart">
            {priorityCounts.map((p) => (
              <div className="admin-bar-item" key={p.priority}>
                <strong>{p.count}</strong>
                <div
                  className={`admin-bar ${p.priority.toLowerCase()}`}
                  style={{ height: `${(p.count / max) * 110}px` }}
                />
                <span>{p.priority}</span>
              </div>
            ))}
          </div>
          <div className="panel-footer">
            <span>{stats.completedTasks} completed</span>
            <span>
              {stats.pending} pending · {stats.overdue} overdue
            </span>
          </div>
        </section>
      </div>
      <div className="admin-dashboard-bottom">
        <div>
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Project progress</h2>
                <p>Active and completed project performance</p>
              </div>
              <Link className="text-link" to="/backend/projects">
                View all
                <ArrowUpRight />
              </Link>
            </div>
            <div className="project-table-scroll">
              <table className="project-table">
                <thead>
                  <tr>
                    <th>PROJECT</th>
                    <th>PROGRESS</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {data.projects.slice(0, 5).map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link
                          to="/backend/projects"
                          search={{ project: p.id }}
                          className="project-name"
                        >
                          <ProjectIcon project={p} />
                          <div>
                            <strong>{p.name}</strong>
                            <small>{p.website}</small>
                          </div>
                        </Link>
                      </td>
                      <td>
                        <Progress project={p} tasks={data.tasks} />
                      </td>
                      <td>
                        <Badge value={p.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="panel section-gap">
            <div className="panel-heading">
              <h2>Recent activity</h2>
              <Link className="text-link" to="/backend/activity-logs">
                All activity
                <ArrowUpRight />
              </Link>
            </div>
            <div className="activity-list">
              {data.activities.slice(0, 4).map((a) => (
                <div className="activity-row" key={a.id}>
                  <div className={`activity-icon ${a.kind}`}>
                    <Activity />
                  </div>
                  <div className="activity-content">
                    {a.text}
                    <small>
                      {data.projects.find((p) => p.id === a.projectId)?.name ?? "Application"}
                    </small>
                  </div>
                  <span className="activity-time">
                    {new Date(a.date).toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
        <section className="panel">
          <div className="panel-heading">
            <h2>System overview</h2>
            <Database size={15} className="text-muted-foreground" />
          </div>
          <div className="admin-system-row">
            <span>Application</span>
            <strong>
              <span className="status-dot" />
              Demo operational
            </strong>
          </div>
          <div className="admin-system-row">
            <span>Database</span>
            <strong>Not connected</strong>
          </div>
          <div className="admin-system-row">
            <span>File storage</span>
            <strong>Simulated</strong>
          </div>
          <div className="admin-system-row">
            <span>Demo file size</span>
            <strong>{(bytes / 1048576).toFixed(2)} MB</strong>
          </div>
          <div className="admin-system-row">
            <span>Document records</span>
            <strong>{documents.length}</strong>
          </div>
          <div className="admin-system-row">
            <span>Last activity</span>
            <strong>
              {data.activities[0]
                ? new Date(data.activities[0].date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                : "No activity"}
            </strong>
          </div>
          <div className="admin-system-row">
            <span>Administrator</span>
            <strong>{admin.profile.name}</strong>
          </div>
          <div className="admin-system-row">
            <span>Account</span>
            <strong>{admin.profile.email}</strong>
          </div>
          <div className="admin-system-footer">
            Browser-only demo data. Authentication, encrypted credentials and live storage are not
            connected.
          </div>
          <div className="px-5 pb-5">
            <Button variant="outline" className="w-full !text-xs" asChild>
              <Link to="/backend/settings">
                Application settings
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
