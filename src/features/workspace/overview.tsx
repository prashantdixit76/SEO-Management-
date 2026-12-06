import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Plus,
  ArrowUpRight,
  ArrowRight,
  FolderKanban,
  CirclePlay,
  CircleCheck,
  ListTodo,
  Clock3,
  TriangleAlert,
  Check,
  Pencil,
  CalendarDays,
  ChevronDown,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "./store";
import { statistics, projectHealth, dateOffset, daysUntil, type Task } from "./models";
import {
  Badge,
  ProjectIcon,
  Progress,
  PageHeading,
  ProjectEditor,
  TaskEditor,
  TaskList,
  formatDate,
  projectLink,
  Empty,
} from "./shared";
export function Overview() {
  const { data } = useWorkspace();
  const navigate = useNavigate();
  const [newProject, setNewProject] = useState(false);
  const [task, setTask] = useState<Task | null>(null);
  const stats = statistics(data);
  const active = data.projects.filter((p) => p.status !== "Completed" && p.status !== "Archived");
  const todayTasks = data.tasks.filter((t) => t.due === dateOffset(0));
  const upcoming = data.tasks
    .filter((t) => t.status !== "Completed" && daysUntil(t.due) > 0)
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 4);
  const health = ["On track", "Needs attention", "Overdue"].map(
    (s) => active.filter((p) => projectHealth(p, data.tasks) === s).length,
  );
  const total = active.length;
  const circumference = 2 * Math.PI * 48;
  const greeting =
    new Date().getHours() < 12
      ? "Good morning"
      : new Date().getHours() < 17
        ? "Good afternoon"
        : "Good evening";
  const cards = [
    {
      label: "Total Projects",
      count: stats.projects,
      icon: FolderKanban,
      detail: "Projects in your workspace",
      color: "",
    },
    {
      label: "Active Projects",
      count: stats.active,
      icon: CirclePlay,
      detail: "Currently in progress",
      color: "text-positive",
    },
    {
      label: "Completed Projects",
      count: stats.completed,
      icon: CircleCheck,
      detail: "Successfully delivered",
      color: "text-positive",
    },
    {
      label: "Total Tasks",
      count: stats.tasks,
      icon: ListTodo,
      detail: `${stats.tasks - stats.pending} completed`,
      color: "",
    },
    {
      label: "Pending Tasks",
      count: stats.pending,
      icon: Clock3,
      detail: "Your next steps",
      color: "text-warning",
    },
    {
      label: "Overdue Tasks",
      count: stats.overdue,
      icon: TriangleAlert,
      detail: stats.overdue ? "Need your attention" : "Everything is on track",
      color: "text-danger",
    },
  ];
  return (
    <>
      <PageHeading
        title={`${greeting}, ${data.profile.name.split(" ")[0]}.`}
        description="Here’s what’s happening with your projects today."
      >
        <Button variant="outline" className="period-button subtle-button" asChild>
          <Link to="/calendar">
            <CalendarDays />
            {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            <ChevronDown />
          </Link>
        </Button>
        <Button className="subtle-button" onClick={() => setNewProject(true)}>
          <Plus />
          New project
        </Button>
      </PageHeading>
      <div className="stats-grid">
        {cards.map((c) => (
          <div className="stat-card" key={c.label}>
            <div className="stat-top">
              <span>{c.label}</span>
              <c.icon className={c.color} />
            </div>
            <div className={`stat-value ${c.label === "Overdue Tasks" ? "text-danger" : ""}`}>
              {String(c.count).padStart(2, "0")}
            </div>
            <div className="stat-bottom">
              <span className={c.color}>
                {c.label === "Active Projects" || c.label === "Completed Projects" ? (
                  <ArrowUpRight />
                ) : null}
              </span>
              {c.detail}
            </div>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="dashboard-left">
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>
                  Project progress <span className="badge">{active.length} ongoing</span>
                </h2>
                <p>A little progress every day adds up.</p>
              </div>
              <Link className="text-link" to="/projects">
                All projects
                <ArrowUpRight />
              </Link>
            </div>
            <table className="project-table">
              <thead>
                <tr>
                  <th>PROJECT</th>
                  <th>PROGRESS</th>
                  <th className="optional-column">DEADLINE</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {active.slice(0, 6).map((p) => (
                  <tr key={p.id} onClick={() => void navigate(projectLink(p.id))}>
                    <td>
                      <Link {...projectLink(p.id)} className="project-name">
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
                    <td className="optional-column">
                      <span>{formatDate(p.end)}</span>
                    </td>
                    <td>
                      <Badge value={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!active.length && <Empty title="No active projects" />}
            <div className="panel-footer">
              <span>
                Showing {Math.min(6, active.length)} of {active.length} ongoing projects
              </span>
              <span>Progress updates in real time</span>
            </div>
          </section>
          <section className="panel section-gap">
            <div className="panel-heading">
              <div>
                <h2>Upcoming deadlines</h2>
                <p>A heads-up for what’s around the corner.</p>
              </div>
              <Link to="/calendar" className="text-link">
                View calendar
                <ArrowUpRight />
              </Link>
            </div>
            {upcoming.map((t) => (
              <div className="deadline-row" key={t.id}>
                <div className="date-tile">
                  <small>
                    {new Date(t.due + "T12:00:00").toLocaleDateString("en-US", { month: "short" })}
                  </small>
                  <strong>{new Date(t.due + "T12:00:00").getDate()}</strong>
                </div>
                <div className="deadline-info">
                  <Button variant="ghost" className="task-title" onClick={() => setTask(t)}>
                    {t.title}
                  </Button>
                  <small>{data.projects.find((p) => p.id === t.projectId)?.name}</small>
                </div>
                <span className={`badge ${daysUntil(t.due) <= 2 ? "high" : ""}`}>
                  {daysUntil(t.due)} day{daysUntil(t.due) === 1 ? "" : "s"} left
                </span>
                <Badge value={t.priority} />
              </div>
            ))}
            {!upcoming.length && <Empty title="No upcoming deadlines" />}
          </section>
        </div>
        <div className="dashboard-right">
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>
                  Today's tasks <span className="badge active">{todayTasks.length}</span>
                </h2>
                <p>
                  Your focus for{" "}
                  {new Date().toLocaleDateString("en-US", { weekday: "long" }).toLowerCase()}.
                </p>
              </div>
              <Link to="/tasks" className="text-link">
                View all
                <ArrowUpRight />
              </Link>
            </div>
            <TaskList tasks={todayTasks.slice(0, 4)} compact onEdit={setTask} />
            <div className="panel-footer">
              <span>
                {todayTasks.filter((t) => t.status === "Completed").length} of {todayTasks.length}{" "}
                completed
              </span>
              <Link to="/tasks" className="text-link">
                Let’s make progress
                <ArrowRight />
              </Link>
            </div>
          </section>
          <section className="panel section-gap">
            <div className="panel-heading">
              <div>
                <h2>Project health</h2>
                <p>Keep every project on the right track.</p>
              </div>
              <span className="text-muted-foreground">
                <TriangleAlert size={14} />
              </span>
            </div>
            <div className="health-content">
              <div className="health-ring">
                <svg viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    strokeWidth="10"
                    className="ring-back"
                  />
                  {health.map((count, i) => (
                    <circle
                      key={i}
                      cx="60"
                      cy="60"
                      r="48"
                      fill="none"
                      strokeWidth="10"
                      className={["ring-success", "ring-warning", "ring-danger"][i]}
                      strokeDasharray={`${total ? (count / total) * circumference : 0} ${circumference}`}
                      strokeDashoffset={
                        -(
                          (health.slice(0, i).reduce((a, b) => a + b, 0) / (total || 1)) *
                          circumference
                        )
                      }
                    />
                  ))}
                </svg>
                <div className="health-ring-center">
                  <strong>{total}</strong>
                  <span>Ongoing projects</span>
                </div>
              </div>
              <div className="health-legend">
                {["On track", "Needs attention", "Overdue"].map((h, i) => (
                  <div
                    className={`legend-row ${i === 1 ? "warning" : i === 2 ? "danger" : ""}`}
                    key={h}
                  >
                    <span>
                      <i />
                      {h}
                    </span>
                    <strong>{String(health[i] ?? 0).padStart(2, "0")}</strong>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className="panel section-gap">
            <div className="panel-heading">
              <h2>Recent activity</h2>
              <span className="text-muted-foreground">
                <Clock3 size={14} />
              </span>
            </div>
            <div className="activity-list">
              {data.activities.slice(0, 4).map((a) => (
                <div className="activity-row" key={a.id}>
                  <div className={`activity-icon ${a.kind}`}>
                    {a.kind === "project" ? <Pencil /> : <Check />}
                  </div>
                  <div className="activity-content">
                    {a.text}
                    <small>{data.projects.find((p) => p.id === a.projectId)?.name}</small>
                  </div>
                  <span className="activity-time">
                    {Math.max(1, Math.floor((Date.now() - new Date(a.date).getTime()) / 60000)) < 60
                      ? `${Math.max(1, Math.floor((Date.now() - new Date(a.date).getTime()) / 60000))}m ago`
                      : `${Math.floor((Date.now() - new Date(a.date).getTime()) / 3600000)}h ago`}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
      {newProject && <ProjectEditor project={null} onClose={() => setNewProject(false)} />}
      {task && <TaskEditor task={task} projectId={null} onClose={() => setTask(null)} />}
    </>
  );
}
