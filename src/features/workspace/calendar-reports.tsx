import { useState } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  Check,
  Pencil,
  Trash2,
  Repeat2,
  ExternalLink,
  Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "./store";
import { dateOffset, daysUntil, type Task, type Report } from "./models";
import {
  PageHeading,
  IconButton,
  TaskEditor,
  ReportEditor,
  Badge,
  ProjectIcon,
  formatDate,
  Empty,
  Confirm,
  projectLink,
} from "./shared";
export function CalendarView() {
  const { data } = useWorkspace();
  const navigate = useNavigate();
  const [date, setDate] = useState(dateOffset(0));
  const [view, setView] = useState("Month");
  const [task, setTask] = useState<Task | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const current = new Date(date + "T12:00:00");
  let days: string[] = [];
  if (view === "Month") {
    const start = new Date(current.getFullYear(), current.getMonth(), 1);
    start.setDate(start.getDate() - start.getDay());
    days = Array.from({ length: 42 }, (_, i) => dateOffset(i, start));
  } else if (view === "Week") {
    const start = new Date(current);
    start.setDate(start.getDate() - start.getDay());
    days = Array.from({ length: 7 }, (_, i) => dateOffset(i, start));
  } else days = [date];
  function move(direction: number) {
    const next = new Date(current);
    if (view === "Month") {
      next.setDate(1);
      next.setMonth(next.getMonth() + direction);
    } else next.setDate(next.getDate() + direction * (view === "Week" ? 7 : 1));
    setDate(dateOffset(0, next));
  }
  return (
    <>
      <PageHeading title="Calendar" description="Your deadlines, without the surprises." />
      <div className="calendar-toolbar">
        <div className="heading-actions">
          <IconButton label="Previous period" onClick={() => move(-1)}>
            <ChevronLeft />
          </IconButton>
          <IconButton label="Next period" onClick={() => move(1)}>
            <ChevronRight />
          </IconButton>
          <h2>
            {current.toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
              ...(view === "Day" ? { day: "numeric" } : {}),
            })}
          </h2>
          <Button variant="outline" size="sm" onClick={() => setDate(dateOffset(0))}>
            Today
          </Button>
        </div>
        <div className="view-toggle !ml-0">
          {["Month", "Week", "Day"].map((v) => (
            <Button
              variant="ghost"
              size="sm"
              key={v}
              className={v === view ? "selected" : ""}
              onClick={() => setView(v)}
            >
              {v}
            </Button>
          ))}
        </div>
      </div>
      <div className={`calendar-grid ${view === "Day" ? "calendar-daily" : ""}`}>
        {(view === "Day"
          ? [current.toLocaleDateString("en-US", { weekday: "long" })]
          : ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
        ).map((d) => (
          <div className="calendar-weekday" key={d}>
            {d.slice(0, 3)}
          </div>
        ))}
        {days.map((day) => {
          const dayTasks = data.tasks.filter((t) => t.due === day);
          const projects = data.projects.filter((p) => p.end === day && p.status !== "Archived");
          const reports = data.reports.filter((r) => r.due === day);
          const total = dayTasks.length + projects.length + reports.length;
          const limit = view === "Month" ? 3 : 100;
          return (
            <div
              key={day}
              className={`calendar-day ${day === dateOffset(0) ? "today" : ""} ${view === "Month" && new Date(day + "T12:00:00").getMonth() !== current.getMonth() ? "outside" : ""}`}
            >
              <span className="calendar-day-number">{new Date(day + "T12:00:00").getDate()}</span>
              {dayTasks.slice(0, limit).map((t) => (
                <Button
                  variant="ghost"
                  className={`calendar-event ${t.status === "Completed" ? "done" : daysUntil(t.due) < 0 ? "late" : ""}`}
                  key={t.id}
                  onClick={() => setTask(t)}
                >
                  {t.title}
                </Button>
              ))}
              {projects.slice(0, Math.max(0, limit - dayTasks.length)).map((p) => (
                <Button
                  variant="ghost"
                  className="calendar-event"
                  key={p.id}
                  onClick={() => void navigate(projectLink(p.id))}
                >
                  Project: {p.name}
                </Button>
              ))}
              {reports.slice(0, Math.max(0, limit - dayTasks.length - projects.length)).map((r) => (
                <Button
                  variant="ghost"
                  className={`calendar-event report ${r.status === "Completed" ? "done" : ""}`}
                  key={r.id}
                  onClick={() => setReport(r)}
                >
                  Report: {data.projects.find((p) => p.id === r.projectId)?.name}
                </Button>
              ))}
              {total > limit && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="!text-[9px] !h-5 !p-0 text-muted-foreground"
                  onClick={() => {
                    setDate(day);
                    setView("Day");
                  }}
                >
                  +{total - limit} more
                </Button>
              )}
            </div>
          );
        })}
      </div>
      <div className="calendar-legend">
        <span className="text-primary">● Upcoming task / project</span>
        <span className="text-positive">● Completed</span>
        <span className="text-danger">● Overdue</span>
        <span className="text-warning">● Monthly report</span>
      </div>
      {task && <TaskEditor task={task} projectId={null} onClose={() => setTask(null)} />}
      {report && <ReportEditor report={report} onClose={() => setReport(null)} />}
    </>
  );
}
export function ReportsView() {
  const { data, completeReport, deleteReport } = useWorkspace();
  const [status, setStatus] = useState("Pending");
  const [project, setProject] = useState("All projects");
  const [editor, setEditor] = useState<Report | "new" | null>(null);
  const [remove, setRemove] = useState<Report | null>(null);
  const list = data.reports
    .filter(
      (r) =>
        (status === "All reports" || r.status === status) &&
        (project === "All projects" || r.projectId === project),
    )
    .sort((a, b) => a.due.localeCompare(b.due));
  const due = data.reports.filter((r) => r.status === "Pending" && daysUntil(r.due) <= 7).length;
  return (
    <>
      <PageHeading
        title="Reports & Reminders"
        description="Stay on schedule. Share your results when they’re ready."
      >
        <Button
          onClick={() => setEditor("new")}
          className="subtle-button"
          disabled={!data.projects.length}
        >
          <Plus />
          Add reminder
        </Button>
      </PageHeading>
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          {
            title: "Upcoming reports",
            count: data.reports.filter((r) => r.status === "Pending").length,
          },
          { title: "Due in the next 7 days", count: due },
          {
            title: "Completed reports",
            count: data.reports.filter((r) => r.status === "Completed").length,
          },
        ].map((s) => (
          <div className="stat-card" key={s.title}>
            <div className="stat-top">
              {s.title}
              <Bell size={15} />
            </div>
            <div className="stat-value">{s.count}</div>
          </div>
        ))}
      </div>
      <div className="filters">
        <select
          className="field-input"
          aria-label="Filter report status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {["Pending", "Completed", "All reports"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          className="field-input"
          aria-label="Filter report project"
          value={project}
          onChange={(e) => setProject(e.target.value)}
        >
          <option>All projects</option>
          {data.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div className="panel project-table-scroll">
        {list.length ? (
          <table className="project-table all-projects-table">
            <thead>
              <tr>
                <th>PROJECT</th>
                <th>REPORT DUE</th>
                <th>SCHEDULE</th>
                <th>STATUS</th>
                <th>REPORT / NOTES</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const p = data.projects.find((p) => p.id === r.projectId);
                return (
                  <tr key={r.id}>
                    <td>
                      {p && (
                        <Link {...projectLink(p.id)} className="project-name">
                          <ProjectIcon project={p} />
                          <div>
                            <strong>{p.name}</strong>
                            <small>Monthly SEO report</small>
                          </div>
                        </Link>
                      )}
                    </td>
                    <td>
                      {formatDate(r.due, true)}
                      <small
                        className={`block mt-1 ${daysUntil(r.due) < 0 && r.status === "Pending" ? "text-danger" : "text-muted-foreground"}`}
                      >
                        {r.status === "Completed"
                          ? "Completed"
                          : daysUntil(r.due) < 0
                            ? "Overdue"
                            : daysUntil(r.due) === 0
                              ? "Due today"
                              : `In ${daysUntil(r.due)} days`}
                      </small>
                    </td>
                    <td>
                      <span className="flex gap-1 items-center">
                        <Repeat2 size={12} />
                        {r.recurring ? "Monthly" : "One time"}
                      </span>
                    </td>
                    <td>
                      <Badge value={r.status} />
                    </td>
                    <td>
                      {r.url ? (
                        <a className="text-link" href={r.url} target="_blank" rel="noreferrer">
                          Open report
                          <ExternalLink />
                        </a>
                      ) : (
                        <Button variant="ghost" className="task-title" onClick={() => setEditor(r)}>
                          Add report link
                        </Button>
                      )}
                      <small className="block text-muted-foreground text-[9px] max-w-44 mt-1">
                        {r.notes}
                      </small>
                    </td>
                    <td>
                      <div className="flex items-center gap-1">
                        {r.status === "Pending" && (
                          <IconButton
                            label={`Complete report for ${p?.name}`}
                            onClick={() => completeReport(r.id)}
                          >
                            <Check />
                          </IconButton>
                        )}
                        <IconButton label="Edit report reminder" onClick={() => setEditor(r)}>
                          <Pencil />
                        </IconButton>
                        <IconButton label="Delete report reminder" onClick={() => setRemove(r)}>
                          <Trash2 />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <Empty
            title="No reports in this view"
            description="Create a reminder or change your filters."
          />
        )}
        <div className="panel-footer">
          <span>{list.length} reports</span>
          <span>Manually prepared. Never auto-generated or sent.</span>
        </div>
      </div>
      {editor && (
        <ReportEditor report={editor === "new" ? null : editor} onClose={() => setEditor(null)} />
      )}
      {remove && (
        <Confirm
          title="Delete this reminder?"
          description="This report reminder will be removed from your schedule."
          onConfirm={() => deleteReport(remove.id)}
          onClose={() => setRemove(null)}
        />
      )}
    </>
  );
}
