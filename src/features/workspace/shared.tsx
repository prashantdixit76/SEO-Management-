import { useState, type ReactNode, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  ChevronRight,
  X,
  Search,
  Check,
  FolderOpen,
  Plus,
  Trash2,
  Pencil,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useWorkspace } from "./store";
import {
  dateOffset,
  daysUntil,
  priorities,
  projectStatuses,
  taskStatuses,
  projectProgress,
  type Project,
  type Task,
  type Report,
} from "./models";
export function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark">
        <img src="/nwp-icon.webp" alt="NWP logo" className="brand-mark-img" />
      </div>
      <div className="brand-text">
        <div className="brand-name">
          nwp<span className="text-positive">.</span>
        </div>
        <div className="brand-subtitle">Next Work Platform</div>
      </div>
    </div>
  );
}
export function IconButton({
  label,
  children,
  onClick,
  className = "",
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={className}
    >
      {children}
    </Button>
  );
}
export function Badge({ value }: { value: string }) {
  return <span className={`badge ${value.toLowerCase().replaceAll(" ", "-")}`}>{value}</span>;
}
export function ProjectIcon({ project }: { project: Project }) {
  return <span className={`project-icon color-${project.color}`}>{project.initials}</span>;
}
export function Progress({ project, tasks }: { project: Project; tasks: Task[] }) {
  const list = tasks.filter((t) => t.projectId === project.id);
  const done = list.filter((t) => t.status === "Completed").length;
  return (
    <div className="progress-cell">
      <div className="progress-label">
        <span>{projectProgress(project.id, tasks)}%</span>
        <small>
          {done}/{list.length} tasks
        </small>
      </div>
      <div className={`progress-track ${project.status === "Completed" ? "green" : ""}`}>
        <div style={{ width: `${projectProgress(project.id, tasks)}%` }} />
      </div>
    </div>
  );
}
export function formatDate(date: string, year = false) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(year ? { year: "numeric" } : {}),
  });
}
export function PageHeading({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="heading-actions">{children}</div>
    </div>
  );
}
export function Empty({
  title = "Nothing here yet",
  description = "Add your first item to get started.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="empty-state">
      <FolderOpen />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
export function Confirm({
  title,
  description,
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="modal-content">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        <div className="form-actions">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            <Trash2 />
            Delete
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
export function Field({
  label,
  children,
  full = false,
}: {
  label: string;
  children: ReactNode;
  full?: boolean;
}) {
  return (
    <label className={`form-field ${full ? "full" : ""}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}
function value(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}
export function ProjectEditor({
  project,
  onClose,
}: {
  project: Project | null;
  onClose: () => void;
}) {
  const { saveProject } = useWorkspace();
  const [error, setError] = useState("");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (value(f, "end") < value(f, "start")) {
      setError("The deadline must be on or after the start date.");
      return;
    }
    const name = value(f, "name");
    saveProject({
      id: project?.id ?? crypto.randomUUID(),
      created: project?.created ?? project?.start ?? dateOffset(0),
      name,
      client: value(f, "client"),
      website: value(f, "website")
        .replace(/^https?:\/\//, "")
        .replace(/\/$/, ""),
      description: value(f, "description"),
      start: value(f, "start"),
      end: value(f, "end"),
      status: value(f, "status") as Project["status"],
      notes: value(f, "notes"),
      developer: value(f, "developer"),
      color: project?.color ?? "blue",
      initials: name
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0] ?? "")
        .join("")
        .toUpperCase(),
      targets: project?.targets ?? [],
    });
    onClose();
  }
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="modal-content">
        <DialogTitle>{project ? "Edit project" : "Create a new project"}</DialogTitle>
        <DialogDescription>Bring your next project into your workspace.</DialogDescription>
        <form onSubmit={submit}>
          <div className="form-grid">
            <Field label="Project name">
              <input
                className="field-input"
                name="name"
                required
                defaultValue={project?.name}
                placeholder="e.g. Bloom & Co."
              />
            </Field>
            <Field label="Client / business name">
              <input
                className="field-input"
                name="client"
                required
                defaultValue={project?.client}
                placeholder="Business name"
              />
            </Field>
            <Field label="Website URL" full>
              <input
                className="field-input"
                name="website"
                required
                defaultValue={project?.website}
                placeholder="example.com"
              />
            </Field>
            <Field label="Start date">
              <input
                className="field-input"
                name="start"
                type="date"
                required
                defaultValue={project?.start ?? dateOffset(0)}
              />
            </Field>
            <Field label="Project deadline">
              <input
                className="field-input"
                name="end"
                type="date"
                required
                defaultValue={project?.end ?? dateOffset(30)}
              />
            </Field>
            <Field label="Status" full>
              <select
                name="status"
                className="field-input"
                defaultValue={project?.status ?? "Not Started"}
              >
                {projectStatuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Description" full>
              <textarea
                className="field-input"
                name="description"
                defaultValue={project?.description}
                placeholder="What are we working towards?"
              />
            </Field>
            <Field label="Project notes" full>
              <textarea className="field-input" name="notes" defaultValue={project?.notes} />
            </Field>
            <Field label="Developer details" full>
              <input
                className="field-input"
                name="developer"
                defaultValue={project?.developer}
                placeholder="Contact details or technical instructions"
              />
            </Field>
          </div>
          {error && <p className="error-text">{error}</p>}
          <div className="form-actions">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              <Check />
              {project ? "Save changes" : "Create project"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function TaskEditor({
  task,
  projectId,
  onClose,
}: {
  task: Task | null;
  projectId: string | null;
  onClose: () => void;
}) {
  const { data, saveTask } = useWorkspace();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const status = value(f, "status") as Task["status"];
    saveTask({
      id: task?.id ?? crypto.randomUUID(),
      projectId: value(f, "projectId"),
      title: value(f, "title"),
      description: value(f, "description"),
      due: value(f, "due"),
      priority: value(f, "priority") as Task["priority"],
      status,
      notes: value(f, "notes"),
      created: task?.created ?? dateOffset(0),
      completed: status === "Completed" ? (task?.completed ?? dateOffset(0)) : null,
      category: value(f, "category"),
    });
    onClose();
  }
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="modal-content">
        <DialogTitle>{task ? "Task details" : "Add a new task"}</DialogTitle>
        <DialogDescription>
          {task
            ? `Created ${formatDate(task.created, true)}${task.completed ? ` · Completed ${formatDate(task.completed, true)}` : ""}`
            : "One clear next step for your project."}
        </DialogDescription>
        <form onSubmit={submit}>
          <div className="form-grid">
            <Field label="Task title" full>
              <input
                className="field-input"
                name="title"
                defaultValue={task?.title}
                required
                placeholder="What needs to be done?"
              />
            </Field>
            <Field label="Project" full>
              <select
                className="field-input"
                name="projectId"
                required
                defaultValue={task?.projectId ?? projectId ?? data.projects[0]?.id}
              >
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Due date">
              <input
                className="field-input"
                type="date"
                name="due"
                defaultValue={task?.due ?? dateOffset(0)}
                required
              />
            </Field>
            <Field label="Priority">
              <select
                className="field-input"
                name="priority"
                defaultValue={task?.priority ?? data.profile.defaultPriority}
              >
                {priorities.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </Field>
            <Field label="Status">
              <select
                className="field-input"
                name="status"
                defaultValue={task?.status ?? data.profile.defaultStatus}
              >
                {taskStatuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Category">
              <input
                className="field-input"
                name="category"
                defaultValue={task?.category}
                placeholder="Custom category"
              />
            </Field>
            <Field label="Description" full>
              <textarea
                className="field-input"
                name="description"
                defaultValue={task?.description}
              />
            </Field>
            <Field label="Notes" full>
              <textarea className="field-input" name="notes" defaultValue={task?.notes} />
            </Field>
          </div>
          <div className="form-actions">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button disabled={!data.projects.length} type="submit">
              <Check />
              {task ? "Save changes" : "Add task"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function TaskList({
  tasks,
  compact = false,
  onEdit,
}: {
  tasks: Task[];
  compact?: boolean;
  onEdit: (task: Task) => void;
}) {
  const { data, completeTask } = useWorkspace();
  return tasks.length ? (
    <>
      {tasks.map((t) => (
        <div className="task-row" key={t.id}>
          <input
            type="checkbox"
            className="task-checkbox"
            aria-label={`Complete ${t.title}`}
            checked={t.status === "Completed"}
            onChange={() => completeTask(t.id)}
          />
          <div className="task-content">
            <Button
              variant="ghost"
              className={`task-title ${t.status === "Completed" ? "completed" : ""}`}
              onClick={() => onEdit(t)}
            >
              {t.title}
            </Button>
            <div className="task-meta">
              <span>{data.projects.find((p) => p.id === t.projectId)?.name}</span>
              <span>·</span>
              <span>
                {compact
                  ? daysUntil(t.due) === 0
                    ? "Today"
                    : formatDate(t.due)
                  : formatDate(t.due)}
              </span>
            </div>
          </div>
          <Badge value={t.priority} />
        </div>
      ))}
    </>
  ) : (
    <Empty title="All caught up" description="There are no tasks in this view." />
  );
}
export function ReportEditor({ report, onClose }: { report: Report | null; onClose: () => void }) {
  const { data, saveReport } = useWorkspace();
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="modal-content">
        <DialogTitle>{report ? "Edit report reminder" : "Schedule a report reminder"}</DialogTitle>
        <DialogDescription>Reports are prepared and completed manually.</DialogDescription>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            saveReport({
              id: report?.id ?? crypto.randomUUID(),
              projectId: value(f, "projectId"),
              due: value(f, "due"),
              status: report?.status ?? "Pending",
              recurring: f.has("recurring"),
              notes: value(f, "notes"),
              url: value(f, "url"),
            });
            onClose();
          }}
        >
          <div className="form-grid">
            <Field label="Project" full>
              <select
                name="projectId"
                className="field-input"
                required
                defaultValue={report?.projectId}
              >
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Report due date" full>
              <input
                name="due"
                type="date"
                className="field-input"
                required
                defaultValue={report?.due ?? dateOffset(7)}
              />
            </Field>
            <Field label="Report link" full>
              <input
                className="field-input"
                type="url"
                name="url"
                defaultValue={report?.url}
                placeholder="https://docs.google.com/..."
              />
            </Field>
            <Field label="Notes" full>
              <textarea className="field-input" name="notes" defaultValue={report?.notes} />
            </Field>
            <label className="form-field full">
              <span>
                <input
                  name="recurring"
                  type="checkbox"
                  defaultChecked={report?.recurring ?? true}
                />{" "}
                Repeat monthly
              </span>
            </label>
          </div>
          <div className="form-actions">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!data.projects.length}>
              Save reminder
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export const projectLink = (id: string) => ({
  to: "/projects/$projectId" as const,
  params: { projectId: id },
});
