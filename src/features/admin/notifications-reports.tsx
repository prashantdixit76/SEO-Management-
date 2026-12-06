import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  CheckCheck,
  Trash2,
  Eye,
  Plus,
  Pencil,
  Check,
  Repeat2,
  ArrowUpRight,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useWorkspace } from "../workspace/store";
import { daysUntil, type Task, type Report } from "../workspace/models";
import { adminNotifications } from "./models";
import {
  PageHeading,
  TaskEditor,
  ReportEditor,
  Confirm,
  Empty,
  Badge,
  ProjectIcon,
  IconButton,
  formatDate,
} from "../workspace/shared";
import { useAdmin } from "./store";
export function AdminNotifications() {
  const { data, setData } = useWorkspace();
  const { admin, setAdmin, log } = useAdmin();
  const navigate = useNavigate();
  const [filter, setFilter] = useState("All notifications");
  const [search, setSearch] = useState("");
  const [task, setTask] = useState<Task | null>(null);
  const [prefs, setPrefs] = useState(false);
  const [remove, setRemove] = useState<string | null>(null);
  const all = adminNotifications(data, admin.settings);
  const list = all.filter(
    (n) =>
      (filter === "All notifications" ||
        (filter === "Unread" && !data.readNotifications.includes(n.id)) ||
        filter === n.kind) &&
      `${n.title} ${n.detail}`.toLowerCase().includes(search.toLowerCase()),
  );
  const read = (id: string) =>
    setData((d) => ({ ...d, readNotifications: [...new Set([...d.readNotifications, id])] }));
  return (
    <>
      <PageHeading
        title="Notifications"
        description="Deadline alerts and reminders across your projects."
      >
        <Button variant="outline" className="subtle-button" onClick={() => setPrefs(true)}>
          <Settings />
          Preferences
        </Button>
        <Button
          className="subtle-button"
          disabled={!all.length}
          onClick={() => {
            setData((d) => ({
              ...d,
              readNotifications: [...new Set([...d.readNotifications, ...all.map((n) => n.id)])],
            }));
            toast.success("All notifications marked read");
          }}
        >
          <CheckCheck />
          Mark all read
        </Button>
      </PageHeading>
      <div className="filters">
        <input
          className="field-input search-field"
          placeholder="Search notifications..."
          aria-label="Admin notification search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="field-input"
          aria-label="Admin notification filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All notifications", "Unread", "upcoming", "overdue", "report", "attention"].map(
            (v) => (
              <option value={v} key={v}>
                {v[0]?.toUpperCase()}
                {v.slice(1)}
              </option>
            ),
          )}
        </select>
      </div>
      <div className="admin-table-wrap">
        {list.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>NOTIFICATION</th>
                <th>PROJECT</th>
                <th>TYPE</th>
                <th>READ STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {list.map((n) => (
                <tr key={n.id}>
                  <td>
                    <strong className="text-xs font-medium">{n.title}</strong>
                    <small>{n.detail}</small>
                  </td>
                  <td>{data.projects.find((p) => p.id === n.projectId)?.name}</td>
                  <td>
                    <Badge value={n.kind} />
                  </td>
                  <td>
                    <Badge value={data.readNotifications.includes(n.id) ? "Read" : "Unread"} />
                  </td>
                  <td>
                    <div className="admin-actions">
                      <IconButton
                        label={`View ${n.detail}`}
                        onClick={() => {
                          read(n.id);
                          const t = data.tasks.find((t) => t.id === n.taskId);
                          if (t) setTask(t);
                          else if (n.kind === "report") void navigate({ to: "/backend/reports" });
                          else
                            void navigate({
                              to: "/backend/projects",
                              search: { project: n.projectId },
                            });
                        }}
                      >
                        <Eye />
                      </IconButton>
                      <IconButton label={`Mark ${n.detail} as read`} onClick={() => read(n.id)}>
                        <CheckCheck />
                      </IconButton>
                      <IconButton
                        label={`Delete notification ${n.detail}`}
                        onClick={() => setRemove(n.id)}
                      >
                        <Trash2 />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="You're all caught up" description="No alerts match this view." />
        )}
        <div className="admin-table-footer">
          <span>{list.length} notifications</span>
          <span>{all.filter((n) => !data.readNotifications.includes(n.id)).length} unread</span>
        </div>
      </div>
      {task && <TaskEditor task={task} projectId={null} onClose={() => setTask(null)} />}
      {remove && (
        <Confirm
          title="Delete this notification?"
          description="This alert will be dismissed from the demo notification center."
          onConfirm={() =>
            setData((d) => ({ ...d, clearedNotifications: [...d.clearedNotifications, remove] }))
          }
          onClose={() => setRemove(null)}
        />
      )}
      {prefs && (
        <Dialog open onOpenChange={setPrefs}>
          <DialogContent className="modal-content">
            <DialogTitle>Reminder preferences</DialogTitle>
            <DialogDescription>
              Choose which simulated reminders appear in the admin notification center.
            </DialogDescription>
            {(
              [
                { key: "taskReminders", label: "Task reminders" },
                { key: "deadlineReminders", label: "Project deadline reminders" },
                { key: "reportReminders", label: "Monthly report reminders" },
              ] as const
            ).map((p) => (
              <div className="settings-row" key={p.key}>
                <h3>{p.label}</h3>
                <Switch
                  aria-label={p.label}
                  checked={admin.settings[p.key]}
                  onCheckedChange={(v) => {
                    setAdmin((a) => ({ ...a, settings: { ...a.settings, [p.key]: v } }));
                    log(`Updated ${p.label.toLowerCase()} preference`, "settings");
                  }}
                />
              </div>
            ))}
            <Button variant="outline" onClick={() => setPrefs(false)}>
              Done
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
export function AdminReports() {
  const { data, completeReport, setData } = useWorkspace();
  const [project, setProject] = useState("All projects");
  const [status, setStatus] = useState("Pending");
  const [editor, setEditor] = useState<Report | "new" | null>(null);
  const [remove, setRemove] = useState<Report | null>(null);
  const list = data.reports
    .filter(
      (r) =>
        (project === "All projects" || r.projectId === project) &&
        (status === "All statuses" || r.status === status),
    )
    .sort((a, b) => a.due.localeCompare(b.due));
  return (
    <>
      <PageHeading
        title="Report Schedules"
        description="Project-wise monthly reminders. Reports are always prepared manually."
      >
        <Button
          className="subtle-button"
          onClick={() => setEditor("new")}
          disabled={!data.projects.length}
        >
          <Plus />
          Add schedule
        </Button>
      </PageHeading>
      <div className="admin-note">
        <Bell />
        NWP only reminds you about reports. No reports are automatically generated or sent.
        Completing a recurring reminder schedules the next month.
      </div>
      <div className="filters">
        <select
          className="field-input"
          value={project}
          aria-label="Admin report project"
          onChange={(e) => setProject(e.target.value)}
        >
          <option>All projects</option>
          {data.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          className="field-input"
          value={status}
          aria-label="Admin report status"
          onChange={(e) => setStatus(e.target.value)}
        >
          {["Pending", "Completed", "All statuses"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="admin-table-wrap">
        {list.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>PROJECT</th>
                <th>MONTHLY DUE DAY</th>
                <th>NEXT REPORT DATE</th>
                <th>REMINDER</th>
                <th>STATUS</th>
                <th>NOTES / LINK</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const p = data.projects.find((p) => p.id === r.projectId);
                return (
                  <tr key={r.id}>
                    <td>
                      {p && (
                        <div className="admin-project-name">
                          <ProjectIcon project={p} />
                          <div>
                            <strong className="text-xs">{p.name}</strong>
                            <small>Monthly SEO report</small>
                          </div>
                        </div>
                      )}
                    </td>
                    <td>{new Date(r.due + "T12:00:00").getDate()} of each month</td>
                    <td>
                      {formatDate(r.due, true)}
                      <small
                        className={
                          daysUntil(r.due) < 0 && r.status === "Pending" ? "text-danger" : ""
                        }
                      >
                        {r.status === "Completed"
                          ? "Completed"
                          : daysUntil(r.due) < 0
                            ? "Overdue"
                            : `In ${daysUntil(r.due)} days`}
                      </small>
                    </td>
                    <td>
                      <span className="flex items-center gap-1">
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
                          <ArrowUpRight />
                        </a>
                      ) : (
                        <Button variant="ghost" className="task-title" onClick={() => setEditor(r)}>
                          Add report link
                        </Button>
                      )}
                      <small className="max-w-48">{r.notes}</small>
                    </td>
                    <td>
                      <div className="admin-actions">
                        {r.status === "Pending" && (
                          <IconButton
                            label={`Complete admin report ${p?.name}`}
                            onClick={() => completeReport(r.id)}
                          >
                            <Check />
                          </IconButton>
                        )}
                        <IconButton label={`Edit schedule ${p?.name}`} onClick={() => setEditor(r)}>
                          <Pencil />
                        </IconButton>
                        <IconButton
                          label={`Delete schedule ${p?.name}`}
                          onClick={() => setRemove(r)}
                        >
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
          <Empty title="No report schedules in this view" />
        )}
        <div className="admin-table-footer">
          <span>{list.length} schedules</span>
          <span>Manual reporting only</span>
        </div>
      </div>
      {editor && (
        <ReportEditor report={editor === "new" ? null : editor} onClose={() => setEditor(null)} />
      )}
      {remove && (
        <Confirm
          title="Delete report schedule?"
          description="This report reminder will be removed from the shared demo data."
          onConfirm={() =>
            setData((d) => ({ ...d, reports: d.reports.filter((r) => r.id !== remove.id) }))
          }
          onClose={() => setRemove(null)}
        />
      )}
    </>
  );
}
