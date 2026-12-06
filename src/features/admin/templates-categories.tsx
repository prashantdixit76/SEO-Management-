import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Check, Info, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useWorkspace } from "../workspace/store";
import { priorities } from "../workspace/models";
import { PageHeading, Field, IconButton, Confirm, Badge, Empty } from "../workspace/shared";
import { useAdmin } from "./store";
import { copyDefaultTargets, type TaskTemplate } from "./models";
export function AdminTemplates() {
  const { admin, setAdmin, log } = useAdmin();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");
  const [editor, setEditor] = useState<TaskTemplate | "new" | null>(null);
  const [remove, setRemove] = useState<TaskTemplate | null>(null);
  const [newCategory, setNewCategory] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const list = admin.templates.filter(
    (t) =>
      (category === "All categories" || t.category === category) &&
      `${t.title} ${t.description}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        title="Task Templates"
        description="Reusable starting points. Always optional, never automatic."
      >
        <Button variant="outline" className="subtle-button" onClick={() => setNewCategory(true)}>
          <Plus />
          New category
        </Button>
        <Button className="subtle-button" onClick={() => setEditor("new")}>
          <Plus />
          Create template
        </Button>
      </PageHeading>
      <div className="filters">
        <input
          className="field-input search-field"
          placeholder="Search templates..."
          aria-label="Search admin templates"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="field-input"
          aria-label="Template category filter"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option>All categories</option>
          {admin.categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="admin-table-wrap">
        {list.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>TEMPLATE</th>
                <th>CATEGORY</th>
                <th>DEFAULT PRIORITY</th>
                <th>SUGGESTED DEADLINE</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {list.map((t) => (
                <tr key={t.id}>
                  <td>
                    <Button variant="ghost" className="task-title" onClick={() => setEditor(t)}>
                      {t.title}
                    </Button>
                    <small className="max-w-80">{t.description}</small>
                  </td>
                  <td>{t.category}</td>
                  <td>
                    <Badge value={t.priority} />
                  </td>
                  <td>{t.days} days after creation</td>
                  <td>
                    <div className="admin-actions">
                      <IconButton label={`Edit template ${t.title}`} onClick={() => setEditor(t)}>
                        <Pencil />
                      </IconButton>
                      <IconButton label={`Delete template ${t.title}`} onClick={() => setRemove(t)}>
                        <Trash2 />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="No matching templates" />
        )}
        <div className="admin-table-footer">
          <span>{list.length} optional templates</span>
          <span>Existing tasks are never overwritten</span>
        </div>
      </div>
      {editor && (
        <TemplateEditor
          template={editor === "new" ? null : editor}
          onClose={() => setEditor(null)}
        />
      )}
      {remove && (
        <Confirm
          title={`Delete template ${remove.title}?`}
          description="Existing project tasks will stay unchanged."
          onConfirm={() => {
            setAdmin((a) => ({ ...a, templates: a.templates.filter((t) => t.id !== remove.id) }));
            log(`Deleted task template: ${remove.title}`, "template");
            toast.success("Template deleted");
          }}
          onClose={() => setRemove(null)}
        />
      )}
      {newCategory && (
        <Dialog open onOpenChange={setNewCategory}>
          <DialogContent className="modal-content">
            <DialogTitle>Create category</DialogTitle>
            <DialogDescription>A category for your optional task templates.</DialogDescription>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = categoryName.trim();
                if (!name) return;
                if (admin.categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
                  toast.error("This category already exists");
                  return;
                }
                setAdmin((a) => ({ ...a, categories: [...a.categories, name] }));
                log(`Created category: ${name}`, "template");
                toast.success("Category created");
                setCategoryName("");
                setNewCategory(false);
              }}
            >
              <Field label="Category name">
                <input
                  className="field-input"
                  required
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                />
              </Field>
              <div className="form-actions">
                <Button type="submit">
                  <Plus />
                  Create category
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
function TemplateEditor({
  template,
  onClose,
}: {
  template: TaskTemplate | null;
  onClose: () => void;
}) {
  const { admin, setAdmin, log } = useAdmin();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const val = (k: string) => String(f.get(k) ?? "").trim();
    const item: TaskTemplate = {
      id: template?.id ?? crypto.randomUUID(),
      title: val("title"),
      description: val("description"),
      category: val("category"),
      priority: val("priority") as TaskTemplate["priority"],
      days: Math.max(0, Number(f.get("days"))),
    };
    setAdmin((a) => ({
      ...a,
      templates: template
        ? a.templates.map((t) => (t.id === template.id ? item : t))
        : [item, ...a.templates],
    }));
    log(`${template ? "Updated" : "Created"} task template: ${item.title}`, "template");
    toast.success("Template saved");
    onClose();
  }
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="modal-content">
        <DialogTitle>{template ? "Edit template" : "Create task template"}</DialogTitle>
        <DialogDescription>
          These defaults apply only when a template is selected.
        </DialogDescription>
        <form onSubmit={submit}>
          <div className="form-grid">
            <Field label="Template title" full>
              <input name="title" className="field-input" required defaultValue={template?.title} />
            </Field>
            <Field label="Category">
              <select name="category" className="field-input" defaultValue={template?.category}>
                {admin.categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Default priority">
              <select
                name="priority"
                className="field-input"
                defaultValue={template?.priority ?? "Medium"}
              >
                {priorities.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </Field>
            <Field label="Suggested deadline (days)" full>
              <input
                name="days"
                className="field-input"
                type="number"
                min="0"
                max="365"
                required
                defaultValue={template?.days ?? 7}
              />
            </Field>
            <Field label="Default description" full>
              <textarea
                className="field-input"
                name="description"
                defaultValue={template?.description}
              />
            </Field>
          </div>
          <div className="form-actions">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              <Check />
              Save template
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function AdminCategories() {
  const { admin, setAdmin, log } = useAdmin();
  const { data, saveProject } = useWorkspace();
  const [tab, setTab] = useState("Project targets");
  const [projectId, setProjectId] = useState(data.projects[0]?.id ?? "");
  const [targets, setTargets] = useState(
    () => data.projects[0]?.targets.map((t) => ({ ...t })) ?? [],
  );
  const [category, setCategory] = useState("");
  const [rename, setRename] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [remove, setRemove] = useState<string | null>(null);
  const [apply, setApply] = useState(false);
  const project = data.projects.find((p) => p.id === projectId);
  function saveTargets() {
    if (!project) return;
    saveProject({
      ...project,
      targets: targets
        .filter((t) => t.category.trim())
        .map((t) => ({ category: t.category.trim(), target: Math.max(0, t.target) })),
    });
  }
  return (
    <>
      <PageHeading
        title="Categories & Targets"
        description="Set clear deliverables, without changing existing project commitments."
      />
      <div className="tabs">
        {["Project targets", "Global target defaults", "Task categories"].map((t) => (
          <Button
            variant="ghost"
            key={t}
            className={`tab ${tab === t ? "selected" : ""}`}
            onClick={() => setTab(t)}
          >
            {t}
          </Button>
        ))}
      </div>
      {tab === "Project targets" ? (
        <section className="max-w-2xl">
          <div className="admin-note">
            <Info />
            Project targets are independent. Global changes never automatically overwrite these
            values.
          </div>
          <label className="form-field mb-6">
            Project
            <select
              className="field-input"
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setTargets(
                  data.projects
                    .find((p) => p.id === e.target.value)
                    ?.targets.map((t) => ({ ...t })) ?? [],
                );
              }}
            >
              {data.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex justify-between mb-4">
            <h2 className="text-sm font-semibold">Monthly targets</h2>
            <Button size="sm" variant="outline" disabled={!project} onClick={() => setApply(true)}>
              <Copy />
              Use global defaults
            </Button>
          </div>
          {targets.map((t, i) => (
            <div className="admin-target-edit" key={i}>
              <input
                className="field-input"
                aria-label={`Project target category ${i + 1}`}
                value={t.category}
                onChange={(e) =>
                  setTargets((v) =>
                    v.map((item, j) => (i === j ? { ...item, category: e.target.value } : item)),
                  )
                }
              />
              <input
                className="field-input"
                aria-label={`${t.category} project target`}
                type="number"
                min="0"
                value={t.target}
                onChange={(e) =>
                  setTargets((v) =>
                    v.map((item, j) =>
                      i === j ? { ...item, target: Math.max(0, Number(e.target.value)) } : item,
                    ),
                  )
                }
              />
              <IconButton
                label={`Remove ${t.category} project target`}
                onClick={() => setTargets((v) => v.filter((_, j) => i !== j))}
              >
                <Trash2 />
              </IconButton>
            </div>
          ))}
          <div className="form-actions">
            <Button
              variant="outline"
              disabled={!project}
              onClick={() => setTargets((v) => [...v, { category: "", target: 1 }])}
            >
              <Plus />
              Add target
            </Button>
            <Button disabled={!project} onClick={saveTargets}>
              <Check />
              Save project targets
            </Button>
          </div>
        </section>
      ) : tab === "Global target defaults" ? (
        <section className="max-w-2xl">
          <p className="admin-section-copy">
            Suggested values only. Existing project targets are not linked to these defaults.
          </p>
          {admin.defaults.map((t, i) => (
            <div className="admin-target-edit" key={i}>
              <input
                className="field-input"
                aria-label={`Default target category ${i + 1}`}
                value={t.category}
                onChange={(e) =>
                  setAdmin((a) => ({
                    ...a,
                    defaults: a.defaults.map((v, j) =>
                      i === j ? { ...v, category: e.target.value } : v,
                    ),
                  }))
                }
              />
              <input
                className="field-input"
                type="number"
                min="0"
                aria-label={`${t.category} global target`}
                value={t.target}
                onChange={(e) =>
                  setAdmin((a) => ({
                    ...a,
                    defaults: a.defaults.map((v, j) =>
                      i === j ? { ...v, target: Math.max(0, Number(e.target.value)) } : v,
                    ),
                  }))
                }
              />
              <IconButton
                label={`Delete ${t.category} global target`}
                onClick={() =>
                  setAdmin((a) => ({ ...a, defaults: a.defaults.filter((_, j) => i !== j) }))
                }
              >
                <Trash2 />
              </IconButton>
            </div>
          ))}
          <div className="form-actions">
            <Button
              variant="outline"
              onClick={() =>
                setAdmin((a) => ({
                  ...a,
                  defaults: [...a.defaults, { category: "New target", target: 1 }],
                }))
              }
            >
              <Plus />
              Add default
            </Button>
            <Button
              onClick={() => {
                log("Updated global target defaults", "settings");
                toast.success("Global defaults saved; project targets unchanged");
              }}
            >
              <Check />
              Save defaults
            </Button>
          </div>
        </section>
      ) : (
        <section className="max-w-2xl">
          <form
            className="flex gap-2 mb-5"
            onSubmit={(e) => {
              e.preventDefault();
              const name = category.trim();
              if (!name) return;
              if (admin.categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
                toast.error("This category already exists");
                return;
              }
              setAdmin((a) => ({ ...a, categories: [...a.categories, name] }));
              log(`Created category: ${name}`, "template");
              setCategory("");
              toast.success("Category created");
            }}
          >
            <input
              className="field-input"
              aria-label="New category name"
              placeholder="Create a task category..."
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
            <Button type="submit">
              <Plus />
              Add category
            </Button>
          </form>
          {admin.categories.map((c) => (
            <div className="admin-category-row" key={c}>
              <span>{c}</span>
              <Badge
                value={`${admin.templates.filter((t) => t.category === c).length} templates`}
              />
              <IconButton
                label={`Rename ${c}`}
                onClick={() => {
                  setRename(c);
                  setNewName(c);
                }}
              >
                <Pencil />
              </IconButton>
              <IconButton label={`Delete category ${c}`} onClick={() => setRemove(c)}>
                <Trash2 />
              </IconButton>
            </div>
          ))}
        </section>
      )}
      {rename && (
        <Dialog open onOpenChange={() => setRename(null)}>
          <DialogContent className="modal-content">
            <DialogTitle>Rename category</DialogTitle>
            <DialogDescription>
              Template categories change; existing project tasks keep their original category.
            </DialogDescription>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = newName.trim();
                if (!name) return;
                if (
                  admin.categories.some(
                    (c) => c !== rename && c.toLowerCase() === name.toLowerCase(),
                  )
                ) {
                  toast.error("This category already exists");
                  return;
                }
                setAdmin((a) => ({
                  ...a,
                  categories: a.categories.map((c) => (c === rename ? name : c)),
                  templates: a.templates.map((t) =>
                    t.category === rename ? { ...t, category: name } : t,
                  ),
                }));
                log(`Renamed category: ${rename} to ${name}`, "template");
                setRename(null);
                toast.success("Category renamed");
              }}
            >
              <Field label="Category name">
                <input
                  className="field-input"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </Field>
              <div className="form-actions">
                <Button type="submit">Save category</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
      {remove && (
        <Confirm
          title={`Delete category ${remove}?`}
          description="Templates will be marked Uncategorized. Existing project tasks are unchanged."
          onConfirm={() => {
            setAdmin((a) => ({
              ...a,
              categories: [
                ...a.categories.filter((c) => c !== remove),
                ...(a.categories.includes("Uncategorized") || remove === "Uncategorized"
                  ? []
                  : ["Uncategorized"]),
              ],
              templates: a.templates.map((t) =>
                t.category === remove ? { ...t, category: "Uncategorized" } : t,
              ),
            }));
            log(`Deleted category: ${remove}`, "template");
            toast.success("Category deleted");
          }}
          onClose={() => setRemove(null)}
        />
      )}
      {apply && (
        <Dialog open onOpenChange={setApply}>
          <DialogContent className="modal-content">
            <DialogTitle>Apply global defaults?</DialogTitle>
            <DialogDescription>
              This replaces the targets in this editor for {project?.name}. Other projects remain
              unchanged. Save project targets to confirm.
            </DialogDescription>
            <div className="form-actions">
              <Button variant="outline" onClick={() => setApply(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setTargets(copyDefaultTargets(admin.defaults));
                  setApply(false);
                }}
              >
                Apply to this project
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
