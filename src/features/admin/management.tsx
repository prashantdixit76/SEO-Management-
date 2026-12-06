import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Archive,
  ArrowUpRight,
  CalendarDays,
  Library,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useWorkspace } from "../workspace/store";
import {
  projectStatuses,
  taskStatuses,
  priorities,
  dateOffset,
  projectProgress,
  type Project,
  type Task,
} from "../workspace/models";
import {
  PageHeading,
  ProjectEditor,
  TaskEditor,
  Confirm,
  Empty,
  ProjectIcon,
  Progress,
  Badge,
  IconButton,
  formatDate,
} from "../workspace/shared";
import { matchesDeadline, createTaskFromTemplate } from "./models";
import { useAdmin } from "./store";
export function AdminProjects({
  openProject,
  create = false,
}: {
  openProject?: string;
  create?: boolean;
}) {
  const { data, saveProject, deleteProject } = useWorkspace();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [sort, setSort] = useState("Deadline");
  const [editor, setEditor] = useState<Project | "new" | null>(create ? "new" : null);
  const [detail, setDetail] = useState<Project | null>(
    data.projects.find((p) => p.id === openProject) ?? null,
  );
  const [remove, setRemove] = useState<Project | null>(null);
  const [archive, setArchive] = useState<Project | null>(null);
  useEffect(() => {
    if (openProject) setDetail(data.projects.find((p) => p.id === openProject) ?? null);
    if (create) setEditor("new");
  }, [openProject, create]);
  const list = data.projects
    .filter(
      (p) =>
        (status === "All statuses" || p.status === status) &&
        `${p.name} ${p.client} ${p.website} ${p.notes}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Progress"
        ? projectProgress(b.id, data.tasks) - projectProgress(a.id, data.tasks)
        : a.end.localeCompare(b.end),
    );
  return (
    <>
      <PageHeading
        title="Project Management"
        description="Manage all projects across your application."
      >
        <Button className="subtle-button" onClick={() => setEditor("new")}>
          <Plus />
          Create project
        </Button>
      </PageHeading>
      <div className="filters">
        <input
          className="field-input search-field"
          placeholder="Search projects or clients..."
          aria-label="Admin project search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="field-input"
          aria-label="Admin project status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option>All statuses</option>
          {projectStatuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          className="field-input"
          aria-label="Admin project sort"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option>Deadline</option>
          <option>Progress</option>
        </select>
      </div>
      <div className="admin-table-wrap">
        {list.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>PROJECT / CLIENT</th>
                <th>WEBSITE</th>
                <th>TIMELINE</th>
                <th>STATUS</th>
                <th>PROGRESS</th>
                <th>CREATED</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="admin-project-name">
                      <ProjectIcon project={p} />
                      <div>
                        <Button variant="ghost" className="task-title" onClick={() => setDetail(p)}>
                          {p.name}
                        </Button>
                        <small>{p.client}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <a
                      className="text-link"
                      href={`https://${p.website}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {p.website}
                      <ArrowUpRight />
                    </a>
                  </td>
                  <td>
                    {formatDate(p.start)} — {formatDate(p.end)}
                    <small>Start date — deadline</small>
                  </td>
                  <td>
                    <Badge value={p.status} />
                  </td>
                  <td>
                    <Progress project={p} tasks={data.tasks} />
                  </td>
                  <td>{formatDate(p.created ?? p.start)}</td>
                  <td>
                    <div className="admin-actions">
                      <IconButton label={`View ${p.name}`} onClick={() => setDetail(p)}>
                        <Eye />
                      </IconButton>
                      <IconButton label={`Edit ${p.name}`} onClick={() => setEditor(p)}>
                        <Pencil />
                      </IconButton>
                      <IconButton label={`Archive ${p.name}`} onClick={() => setArchive(p)}>
                        <Archive />
                      </IconButton>
                      <IconButton label={`Delete ${p.name}`} onClick={() => setRemove(p)}>
                        <Trash2 />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="No matching projects" />
        )}
        <div className="admin-table-footer">
          <span>{list.length} projects</span>
          <span>Shared with the NWP workspace</span>
        </div>
      </div>
      {editor && (
        <ProjectEditor
          project={editor === "new" ? null : editor}
          onClose={() => {
            setEditor(null);
            if (create) void navigate({ to: "/backend/projects", search: {} });
          }}
        />
      )}
      {remove && (
        <Confirm
          title={`Delete ${remove.name}?`}
          description="This removes the project and its related tasks, reports and vault items from both demo experiences."
          onConfirm={() => deleteProject(remove.id)}
          onClose={() => setRemove(null)}
        />
      )}
      {archive && (
        <Dialog open onOpenChange={() => setArchive(null)}>
          <DialogContent className="modal-content">
            <DialogTitle>
              {archive.status === "Archived" ? "Restore" : "Archive"} {archive.name}?
            </DialogTitle>
            <DialogDescription>
              {archive.status === "Archived"
                ? "Restore this project to Active status."
                : "Archiving preserves all tasks and resources while removing the project from active work."}
            </DialogDescription>
            <div className="form-actions">
              <Button variant="outline" onClick={() => setArchive(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  saveProject({
                    ...archive,
                    status: archive.status === "Archived" ? "Active" : "Archived",
                  });
                  setArchive(null);
                }}
              >
                <Archive />
                {archive.status === "Archived" ? "Restore project" : "Archive project"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      {detail && (
        <Dialog
          open
          onOpenChange={() => {
            setDetail(null);
            if (openProject) void navigate({ to: "/backend/projects", search: {} });
          }}
        >
          <DialogContent className="modal-content admin-wide-dialog">
            <DialogTitle>{detail.name}</DialogTitle>
            <DialogDescription>{detail.description || "Project details"}</DialogDescription>
            <dl className="admin-detail">
              <div>
                <dt>Client</dt>
                <dd>{detail.client}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <Badge value={detail.status} />
                </dd>
              </div>
              <div>
                <dt>Website</dt>
                <dd>
                  <a
                    className="text-link"
                    href={`https://${detail.website}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {detail.website}
                    <ArrowUpRight />
                  </a>
                </dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{formatDate(detail.created ?? detail.start, true)}</dd>
              </div>
              <div>
                <dt>Start date</dt>
                <dd>{formatDate(detail.start, true)}</dd>
              </div>
              <div>
                <dt>Deadline</dt>
                <dd>{formatDate(detail.end, true)}</dd>
              </div>
              <div className="full">
                <dt>Progress</dt>
                <dd>
                  <Progress project={detail} tasks={data.tasks} />
                </dd>
              </div>
              <div className="full">
                <dt>Notes</dt>
                <dd>{detail.notes || "No notes"}</dd>
              </div>
              <div className="full">
                <dt>Developer details</dt>
                <dd>{detail.developer || "Not provided"}</dd>
              </div>
            </dl>
            <div className="form-actions">
              <Button
                variant="outline"
                onClick={() => {
                  const p = detail;
                  setDetail(null);
                  setEditor(p);
                }}
              >
                <Pencil />
                Edit project
              </Button>
              <Button
                onClick={() => {
                  setDetail(null);
                  void navigate({ to: "/backend/tasks", search: { project: detail.id } });
                }}
              >
                Project tasks
                <ArrowUpRight />
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
export function AdminTasks({ projectId }: { projectId?: string }) {
  const { data, saveTask, deleteTask, completeTask } = useWorkspace();
  const { admin } = useAdmin();
  const [search, setSearch] = useState("");
  const [project, setProject] = useState(projectId ?? "All projects");
  const [status, setStatus] = useState("All statuses");
  const [priority, setPriority] = useState("All priorities");
  const [deadline, setDeadline] = useState("All deadlines");
  const [editor, setEditor] = useState<Task | "new" | null>(null);
  const [remove, setRemove] = useState<Task | null>(null);
  const [library, setLibrary] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [destination, setDestination] = useState(projectId ?? data.projects[0]?.id ?? "");
  useEffect(() => setProject(projectId ?? "All projects"), [projectId]);
  const list = data.tasks
    .filter(
      (t) =>
        (project === "All projects" || t.projectId === project) &&
        (status === "All statuses" || t.status === status) &&
        (priority === "All priorities" || t.priority === priority) &&
        matchesDeadline(t, deadline) &&
        `${t.title} ${t.category} ${t.notes}`.toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) => a.due.localeCompare(b.due));
  return (
    <>
      <PageHeading
        title="Task Management"
        description="Every task, deadline and deliverable in one place."
      >
        <Button variant="outline" className="subtle-button" onClick={() => setLibrary(true)}>
          <Library />
          Apply templates
        </Button>
        <Button
          className="subtle-button"
          disabled={!data.projects.length}
          onClick={() => setEditor("new")}
        >
          <Plus />
          Add task
        </Button>
      </PageHeading>
      <div className="filters">
        <input
          className="field-input search-field"
          aria-label="Admin task search"
          placeholder="Search tasks or categories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="field-input"
          aria-label="Admin task project"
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
        <select
          className="field-input"
          aria-label="Admin task status filter"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option>All statuses</option>
          {taskStatuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          className="field-input"
          aria-label="Admin task priority filter"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          <option>All priorities</option>
          {priorities.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          className="field-input"
          aria-label="Admin task deadline filter"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        >
          {["All deadlines", "Overdue", "Due today", "Next 7 days"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="admin-table-wrap">
        {list.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>TASK / CATEGORY</th>
                <th>PROJECT</th>
                <th>PRIORITY</th>
                <th>STATUS</th>
                <th>DUE DATE</th>
                <th>CREATED</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {list.map((t) => (
                <tr key={t.id}>
                  <td>
                    <div className="flex items-center gap-2 admin-task-title">
                      <input
                        className="task-checkbox"
                        type="checkbox"
                        checked={t.status === "Completed"}
                        aria-label={`Complete admin task ${t.title}`}
                        onChange={() => completeTask(t.id)}
                      />
                      <Button
                        variant="ghost"
                        className={`task-title ${t.status === "Completed" ? "completed" : ""}`}
                        onClick={() => setEditor(t)}
                      >
                        {t.title}
                      </Button>
                    </div>
                    <small className="ml-6">{t.category || "Uncategorized"}</small>
                  </td>
                  <td>{data.projects.find((p) => p.id === t.projectId)?.name}</td>
                  <td>
                    <select
                      className="field-input"
                      aria-label={`Priority of ${t.title}`}
                      value={t.priority}
                      onChange={(e) =>
                        saveTask({ ...t, priority: e.target.value as Task["priority"] })
                      }
                    >
                      {priorities.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      className="field-input"
                      aria-label={`Status of ${t.title}`}
                      value={t.status}
                      onChange={(e) =>
                        saveTask({
                          ...t,
                          status: e.target.value as Task["status"],
                          completed: e.target.value === "Completed" ? dateOffset(0) : null,
                        })
                      }
                    >
                      {taskStatuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      className="field-input"
                      aria-label={`Deadline of ${t.title}`}
                      type="date"
                      required
                      value={t.due}
                      onChange={(e) => {
                        if (e.target.value) saveTask({ ...t, due: e.target.value });
                      }}
                    />
                  </td>
                  <td>{formatDate(t.created)}</td>
                  <td>
                    <div className="admin-actions">
                      <IconButton label={`Edit admin task ${t.title}`} onClick={() => setEditor(t)}>
                        <Pencil />
                      </IconButton>
                      <IconButton
                        label={`Delete admin task ${t.title}`}
                        onClick={() => setRemove(t)}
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
          <Empty title="No matching tasks" />
        )}
        <div className="admin-table-footer">
          <span>{list.length} tasks</span>
          <span>{list.filter((t) => t.status === "Completed").length} completed</span>
        </div>
      </div>
      {editor && (
        <TaskEditor
          task={editor === "new" ? null : editor}
          projectId={project === "All projects" ? null : project}
          onClose={() => setEditor(null)}
        />
      )}
      {remove && (
        <Confirm
          title={`Delete ${remove.title}?`}
          description="This removes the task from the shared demo workspace."
          onConfirm={() => deleteTask(remove.id)}
          onClose={() => setRemove(null)}
        />
      )}
      {library && (
        <Dialog open onOpenChange={setLibrary}>
          <DialogContent className="modal-content admin-wide-dialog">
            <DialogTitle>Apply optional templates</DialogTitle>
            <DialogDescription>
              Only selected templates become tasks. Template defaults are copied, not linked.
            </DialogDescription>
            <label className="form-field">
              Destination project
              <select
                className="field-input"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
              >
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="template-list">
              {admin.templates.map((t) => (
                <label key={t.id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(t.id)}
                    onChange={(e) =>
                      setSelected((v) =>
                        e.target.checked ? [...v, t.id] : v.filter((id) => id !== t.id),
                      )
                    }
                  />
                  {t.title}
                </label>
              ))}
            </div>
            <div className="form-actions">
              <Button variant="outline" onClick={() => setLibrary(false)}>
                Cancel
              </Button>
              <Button
                disabled={!selected.length || !destination}
                onClick={() => {
                  admin.templates
                    .filter((t) => selected.includes(t.id))
                    .forEach((t) => saveTask(createTaskFromTemplate(t, destination)));
                  setSelected([]);
                  setLibrary(false);
                }}
              >
                <Plus />
                Create {selected.length} tasks
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
