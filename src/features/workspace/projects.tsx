import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Plus,
  LayoutGrid,
  List,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowLeft,
  Library,
  Check,
  X,
  ExternalLink,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useWorkspace } from "./store";
import {
  projectStatuses,
  taskStatuses,
  priorities,
  projectProgress,
  projectHealth,
  dateOffset,
  daysUntil,
  type Project,
  type Task,
} from "./models";
import {
  PageHeading,
  ProjectIcon,
  Progress,
  Badge,
  ProjectEditor,
  TaskEditor,
  Confirm,
  Empty,
  IconButton,
  formatDate,
  projectLink,
  TaskList,
} from "./shared";
import { VaultView } from "./vault";
export function Projects() {
  const { data, deleteProject } = useWorkspace();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [sort, setSort] = useState("Deadline");
  const [view, setView] = useState("list");
  const [editor, setEditor] = useState<Project | "new" | null>(null);
  const [remove, setRemove] = useState<Project | null>(null);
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
      <PageHeading title="Projects" description="Every project, one clear view.">
        <Button onClick={() => setEditor("new")} className="subtle-button">
          <Plus />
          New project
        </Button>
      </PageHeading>
      <div className="filters">
        <input
          className="field-input search-field"
          placeholder="Search projects..."
          aria-label="Search projects"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="field-input"
          aria-label="Filter project status"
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
          aria-label="Sort projects"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option>Deadline</option>
          <option>Progress</option>
        </select>
        <div className="view-toggle">
          <IconButton
            label="List view"
            className={view === "list" ? "selected" : ""}
            onClick={() => setView("list")}
          >
            <List />
          </IconButton>
          <IconButton
            label="Card view"
            className={view === "cards" ? "selected" : ""}
            onClick={() => setView("cards")}
          >
            <LayoutGrid />
          </IconButton>
        </div>
      </div>
      {!list.length ? (
        <Empty
          title="No projects found"
          description="Try a different search or create a project."
        />
      ) : view === "list" ? (
        <div className="panel project-table-scroll">
          <table className="project-table all-projects-table">
            <thead>
              <tr>
                <th>PROJECT / CLIENT</th>
                <th>PROGRESS</th>
                <th>START DATE</th>
                <th>DEADLINE</th>
                <th>STATUS</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} onClick={() => void navigate(projectLink(p.id))}>
                  <td>
                    <Link {...projectLink(p.id)} className="project-name">
                      <ProjectIcon project={p} />
                      <div>
                        <strong>{p.name}</strong>
                        <small>
                          {p.client} · {p.website}
                        </small>
                      </div>
                    </Link>
                  </td>
                  <td>
                    <Progress project={p} tasks={data.tasks} />
                  </td>
                  <td>{formatDate(p.start)}</td>
                  <td>{formatDate(p.end)}</td>
                  <td>
                    <Badge value={p.status} />
                  </td>
                  <td>
                    <div onClick={(e) => e.stopPropagation()} className="flex gap-1">
                      <IconButton label={`Edit ${p.name}`} onClick={() => setEditor(p)}>
                        <Pencil />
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
          <div className="panel-footer">
            <span>{list.length} projects</span>
            <span>Your next great result starts here.</span>
          </div>
        </div>
      ) : (
        <div className="project-cards">
          {list.map((p) => (
            <article className="project-card" key={p.id}>
              <div className="project-card-heading">
                <ProjectIcon project={p} />
                <div>
                  <h2>
                    <Link {...projectLink(p.id)}>{p.name}</Link>
                  </h2>
                  <a
                    className="text-link mt-1"
                    href={`https://${p.website}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {p.website}
                    <ExternalLink size={10} />
                  </a>
                </div>
                <IconButton
                  label={`Edit ${p.name}`}
                  className="ml-auto"
                  onClick={() => setEditor(p)}
                >
                  <Pencil />
                </IconButton>
                <IconButton label={`Delete ${p.name}`} onClick={() => setRemove(p)}>
                  <Trash2 />
                </IconButton>
              </div>
              <Badge value={p.status} />
              <p>{p.description || p.client}</p>
              <Progress project={p} tasks={data.tasks} />
              <div className="project-card-footer">
                <span className="text-muted-foreground">Due {formatDate(p.end)}</span>
                <Link {...projectLink(p.id)} className="text-link">
                  Open project
                  <ArrowUpRight />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
      {editor && (
        <ProjectEditor project={editor === "new" ? null : editor} onClose={() => setEditor(null)} />
      )}
      {remove && (
        <Confirm
          title={`Delete ${remove.name}?`}
          description="This will also remove its tasks, reports and vault items from this device. This cannot be undone."
          onConfirm={() => deleteProject(remove.id)}
          onClose={() => setRemove(null)}
        />
      )}
    </>
  );
}
export function Tasks({
  projectId = null,
  embedded = false,
}: {
  projectId?: string | null;
  embedded?: boolean;
}) {
  const { data, templates: templateLibrary, deleteTask, completeTask, saveTask } = useWorkspace();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [priority, setPriority] = useState("All priorities");
  const [projectFilter, setProjectFilter] = useState(projectId ?? "All projects");
  const [editor, setEditor] = useState<Task | "new" | null>(null);
  const [remove, setRemove] = useState<Task | null>(null);
  const [templates, setTemplates] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [templateProject, setTemplateProject] = useState(projectId ?? data.projects[0]?.id ?? "");
  const [templateDate, setTemplateDate] = useState(dateOffset(7));
  const [quick, setQuick] = useState("");
  const activeTemplateProject = templateProject || projectId || data.projects[0]?.id || "";
  const list = data.tasks
    .filter(
      (t) =>
        (!projectId || t.projectId === projectId) &&
        (projectFilter === "All projects" || t.projectId === projectFilter) &&
        (status === "All statuses" || t.status === status) &&
        (priority === "All priorities" || t.priority === priority) &&
        `${t.title} ${t.notes} ${t.category}`.toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) => a.due.localeCompare(b.due));
  const create = (
    title: string,
    pid: string,
    due = dateOffset(0),
    category = "SEO",
    description = "",
    priorityValue = data.profile.defaultPriority,
  ) =>
    saveTask({
      id: crypto.randomUUID(),
      projectId: pid,
      title,
      description,
      due,
      priority: priorityValue,
      status: data.profile.defaultStatus,
      notes: "",
      created: dateOffset(0),
      completed: null,
      category,
    });
  return (
    <>
      {!embedded ? (
        <PageHeading title="My Tasks" description="Small steps. Meaningful progress.">
          <Button variant="outline" className="subtle-button" onClick={() => setTemplates(true)}>
            <Library />
            SEO library
          </Button>
          <Button
            className="subtle-button"
            onClick={() => setEditor("new")}
            disabled={!data.projects.length}
          >
            <Plus />
            Add task
          </Button>
        </PageHeading>
      ) : (
        <div className="heading-actions mb-5 justify-end">
          <Button variant="outline" onClick={() => setTemplates(true)}>
            <Library />
            SEO library
          </Button>
          <Button onClick={() => setEditor("new")}>
            <Plus />
            Add task
          </Button>
        </div>
      )}
      <div className="filters">
        <input
          className="field-input search-field"
          value={search}
          placeholder="Search tasks..."
          aria-label="Search tasks"
          onChange={(e) => setSearch(e.target.value)}
        />
        {!projectId && (
          <select
            className="field-input"
            value={projectFilter}
            aria-label="Filter by project"
            onChange={(e) => setProjectFilter(e.target.value)}
          >
            <option>All projects</option>
            {data.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
        <select
          className="field-input"
          value={status}
          aria-label="Filter task status"
          onChange={(e) => setStatus(e.target.value)}
        >
          <option>All statuses</option>
          {taskStatuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          className="field-input"
          value={priority}
          aria-label="Filter task priority"
          onChange={(e) => setPriority(e.target.value)}
        >
          <option>All priorities</option>
          {priorities.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>
      {projectId && (
        <form
          className="flex gap-2 mb-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (quick.trim()) {
              create(quick.trim(), projectId);
              setQuick("");
            }
          }}
        >
          <input
            className="field-input"
            aria-label="Quick task title"
            placeholder="Add a quick task..."
            value={quick}
            onChange={(e) => setQuick(e.target.value)}
            required
          />
          <Button type="submit">
            <Plus />
            Add
          </Button>
        </form>
      )}
      <div className="panel project-table-scroll">
        {list.length ? (
          <table className="project-table tasks-table">
            <thead>
              <tr>
                <th>TASK</th>
                {!projectId && <th>PROJECT</th>}
                <th>PRIORITY</th>
                <th>DUE DATE</th>
                <th>STATUS</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((t) => (
                <tr key={t.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="task-checkbox"
                        aria-label={`Complete ${t.title}`}
                        checked={t.status === "Completed"}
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
                    <span className="task-meta ml-7">{t.category}</span>
                  </td>
                  {!projectId && (
                    <td>
                      <Link {...projectLink(t.projectId)}>
                        {data.projects.find((p) => p.id === t.projectId)?.name}
                      </Link>
                    </td>
                  )}
                  <td>
                    <Badge value={t.priority} />
                  </td>
                  <td
                    className={
                      daysUntil(t.due) < 0 && t.status !== "Completed" ? "text-danger" : ""
                    }
                  >
                    {formatDate(t.due)}
                    {daysUntil(t.due) < 0 && t.status !== "Completed" && (
                      <small className="block mt-1">Overdue</small>
                    )}
                  </td>
                  <td>
                    <select
                      className="field-input !min-h-8 !p-1 !text-[10px]"
                      aria-label={`Status for ${t.title}`}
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
                    <div className="flex">
                      <IconButton label={`Edit ${t.title}`} onClick={() => setEditor(t)}>
                        <Pencil />
                      </IconButton>
                      <IconButton label={`Delete ${t.title}`} onClick={() => setRemove(t)}>
                        <Trash2 />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="No matching tasks" description="Change your filters or add a new task." />
        )}
        <div className="panel-footer">
          {list.length} tasks · {list.filter((t) => t.status === "Completed").length} completed
        </div>
      </div>
      {editor && (
        <TaskEditor
          task={editor === "new" ? null : editor}
          projectId={projectId}
          onClose={() => setEditor(null)}
        />
      )}
      {remove && (
        <Confirm
          title={`Delete “${remove.title}”?`}
          description="This task will be permanently removed from this device."
          onConfirm={() => deleteTask(remove.id)}
          onClose={() => setRemove(null)}
        />
      )}
      {templates && (
        <Dialog open onOpenChange={setTemplates}>
          <DialogContent className="modal-content">
            <DialogTitle>SEO task library</DialogTitle>
            <DialogDescription>
              Select only what this project needs. You can customize each task afterwards.
            </DialogDescription>
            <select
              className="field-input"
              aria-label="Template project"
              value={activeTemplateProject}
              onChange={(e) => setTemplateProject(e.target.value)}
            >
              {data.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <label className="form-field">
              Due date
              <input
                type="date"
                className="field-input"
                aria-label="Template due date"
                value={templateDate}
                onChange={(e) => setTemplateDate(e.target.value)}
              />
            </label>
            <div className="template-list">
              {templateLibrary.map((tpl) => (
                <label key={tpl.id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(tpl.title)}
                    onChange={(e) =>
                      setSelected((v) =>
                        e.target.checked ? [...v, tpl.title] : v.filter((t) => t !== tpl.title),
                      )
                    }
                  />
                  {tpl.title}
                </label>
              ))}
            </div>
            <div className="form-actions">
              <Button variant="outline" onClick={() => setTemplates(false)}>
                Cancel
              </Button>
              <Button
                disabled={!selected.length || !activeTemplateProject || !templateDate}
                onClick={() => {
                  selected.forEach((s) => {
                    const tpl = templateLibrary.find((item) => item.title === s);
                    create(
                      s,
                      activeTemplateProject,
                      templateDate,
                      tpl?.category ?? "SEO",
                      tpl?.description ?? "",
                      tpl?.priority ?? data.profile.defaultPriority,
                    );
                  });
                  setTemplates(false);
                  setSelected([]);
                }}
              >
                <Plus />
                Add {selected.length} tasks
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
export function ProjectDetail({ id }: { id: string }) {
  const { data, setData, saveProject, deleteProject } = useWorkspace();
  const navigate = useNavigate();
  const project = data.projects.find((p) => p.id === id);
  const [tab, setTab] = useState("Overview");
  const [edit, setEdit] = useState(false);
  const [remove, setRemove] = useState(false);
  const [task, setTask] = useState<Task | null>(null);
  const [category, setCategory] = useState("");
  const [target, setTarget] = useState(1);
  if (!project)
    return (
      <>
        <Button variant="ghost" asChild>
          <Link to="/projects">
            <ArrowLeft />
            Back to projects
          </Link>
        </Button>
        <Empty title="Project not found" description="This project may have been removed." />
      </>
    );
  const tasks = data.tasks.filter((t) => t.projectId === id);
  return (
    <>
      <Button variant="ghost" className="mb-4 !px-0 text-muted-foreground" asChild>
        <Link to="/projects">
          <ArrowLeft />
          All projects
        </Link>
      </Button>
      <div className="page-heading">
        <div className="project-detail-heading">
          <ProjectIcon project={project} />
          <div>
            <h1>{project.name}</h1>
            <p>{project.description}</p>
            <a
              className="text-link mt-2"
              href={`https://${project.website}`}
              target="_blank"
              rel="noreferrer"
            >
              {project.website}
              <ExternalLink />
            </a>
          </div>
        </div>
        <div className="heading-actions">
          <IconButton label="Delete project" onClick={() => setRemove(true)}>
            <Trash2 />
          </IconButton>
          <Button variant="outline" onClick={() => setEdit(true)}>
            <Pencil />
            Edit
          </Button>
        </div>
      </div>
      <div className="tabs">
        {["Overview", "Tasks", "Project Vault", "Targets"].map((t) => (
          <Button
            variant="ghost"
            className={`tab ${tab === t ? "selected" : ""}`}
            key={t}
            onClick={() => setTab(t)}
          >
            {t}
            {t === "Tasks" ? ` (${tasks.length})` : ""}
          </Button>
        ))}
      </div>
      {tab === "Tasks" ? (
        <Tasks projectId={id} embedded />
      ) : tab === "Project Vault" ? (
        <VaultView projectId={id} embedded />
      ) : tab === "Targets" ? (
        <section className="max-w-xl">
          <h2 className="text-base font-semibold mb-2">Project targets</h2>
          <p className="text-muted-foreground text-xs mb-6">
            Monthly deliverables for {project.name}.
          </p>
          {project.targets.map((t, i) => (
            <div className="target-row" key={i}>
              <span>{t.category}</span>
              <input
                className="field-input"
                type="number"
                min="0"
                aria-label={`${t.category} target`}
                value={t.target}
                onChange={(e) =>
                  setData((d) => ({
                    ...d,
                    projects: d.projects.map((p) =>
                      p.id === project.id
                        ? {
                            ...p,
                            targets: p.targets.map((v, j) =>
                              j === i ? { ...v, target: Math.max(0, Number(e.target.value)) } : v,
                            ),
                          }
                        : p,
                    ),
                  }))
                }
                onBlur={() => saveProject(project)}
              />
              <IconButton
                label={`Remove ${t.category} target`}
                onClick={() =>
                  saveProject({ ...project, targets: project.targets.filter((_, j) => j !== i) })
                }
              >
                <Trash2 />
              </IconButton>
            </div>
          ))}
          <form
            className="target-row mt-6"
            onSubmit={(e) => {
              e.preventDefault();
              if (category.trim()) {
                saveProject({
                  ...project,
                  targets: [...project.targets, { category: category.trim(), target }],
                });
                setCategory("");
              }
            }}
          >
            <input
              className="field-input !w-auto flex-1"
              placeholder="Custom category"
              aria-label="Target category"
              value={category}
              required
              onChange={(e) => setCategory(e.target.value)}
            />
            <input
              className="field-input"
              aria-label="New target amount"
              type="number"
              min="0"
              value={target}
              onChange={(e) => setTarget(Math.max(0, Number(e.target.value)))}
            />
            <Button type="submit" size="icon" aria-label="Add target">
              <Plus />
            </Button>
          </form>
        </section>
      ) : (
        <div className="detail-grid">
          <div>
            <div className="detail-section !border-t-0 !pt-0">
              <h2>Project overview</h2>
              <dl className="detail-facts">
                <div>
                  <dt>Client / business</dt>
                  <dd>{project.client}</dd>
                </div>
                <div>
                  <dt>Project status</dt>
                  <dd>
                    <Badge value={project.status} />
                  </dd>
                </div>
                <div>
                  <dt>Start date</dt>
                  <dd>{formatDate(project.start, true)}</dd>
                </div>
                <div>
                  <dt>Deadline</dt>
                  <dd>{formatDate(project.end, true)}</dd>
                </div>
                <div>
                  <dt>Duration</dt>
                  <dd>{daysUntil(project.end, project.start) + 1} days</dd>
                </div>
                <div>
                  <dt>Project health</dt>
                  <dd>
                    <Badge value={projectHealth(project, data.tasks)} />
                  </dd>
                </div>
              </dl>
            </div>
            <div className="detail-section">
              <h2>Project notes</h2>
              <p>{project.notes || "No notes added yet."}</p>
            </div>
            <div className="detail-section">
              <h2>Developer details</h2>
              <p>{project.developer || "No developer details added."}</p>
            </div>
            <section className="panel section-gap">
              <div className="panel-heading">
                <h2>Upcoming tasks</h2>
                <Button variant="ghost" className="text-link" onClick={() => setTab("Tasks")}>
                  All tasks
                  <ArrowUpRight />
                </Button>
              </div>
              <TaskList
                tasks={tasks
                  .filter((t) => t.status !== "Completed")
                  .sort((a, b) => a.due.localeCompare(b.due))
                  .slice(0, 4)}
                onEdit={setTask}
              />
            </section>
          </div>
          <aside>
            <section className="panel">
              <div className="panel-heading">
                <h2>Project progress</h2>
              </div>
              <div className="p-5 pt-0">
                <div className="text-4xl font-semibold mb-5">
                  {projectProgress(id, data.tasks)}
                  <span className="text-xl text-muted-foreground">%</span>
                </div>
                <Progress project={project} tasks={data.tasks} />
                <div className="detail-section mt-5">
                  <dl className="detail-facts">
                    <div>
                      <dt>Total tasks</dt>
                      <dd>{tasks.length}</dd>
                    </div>
                    <div>
                      <dt>Completed</dt>
                      <dd>{tasks.filter((t) => t.status === "Completed").length}</dd>
                    </div>
                    <div>
                      <dt>Pending</dt>
                      <dd>{tasks.filter((t) => t.status !== "Completed").length}</dd>
                    </div>
                    <div>
                      <dt>Overdue</dt>
                      <dd>
                        {
                          tasks.filter((t) => t.due < dateOffset(0) && t.status !== "Completed")
                            .length
                        }
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </section>
            <section className="panel section-gap">
              <div className="panel-heading">
                <h2>Monthly targets</h2>
                <Button variant="ghost" className="text-link" onClick={() => setTab("Targets")}>
                  Edit
                  <Pencil />
                </Button>
              </div>
              <div className="px-5 pb-5">
                {project.targets.length ? (
                  project.targets.map((t, i) => (
                    <div className="target-row" key={i}>
                      <span>{t.category}</span>
                      <strong>{t.target}</strong>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">No targets set.</p>
                )}
              </div>
            </section>
          </aside>
        </div>
      )}
      {edit && <ProjectEditor project={project} onClose={() => setEdit(false)} />}
      {remove && (
        <Confirm
          title={`Delete ${project.name}?`}
          description="All related tasks, reports and vault items will also be removed."
          onConfirm={() => {
            deleteProject(id);
            void navigate({ to: "/projects" });
          }}
          onClose={() => setRemove(false)}
        />
      )}
      {task && <TaskEditor task={task} projectId={id} onClose={() => setTask(null)} />}
    </>
  );
}
