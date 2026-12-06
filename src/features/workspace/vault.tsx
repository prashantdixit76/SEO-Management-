import { useRef, useState, type FormEvent } from "react";
import {
  LockKeyhole,
  FileText,
  Link2,
  StickyNote,
  Plus,
  Eye,
  EyeOff,
  Copy,
  ExternalLink,
  Trash2,
  Pencil,
  Upload,
  ShieldCheck,
  Check,
  LoaderCircle,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useWorkspace } from "./store";
import { dateOffset, type VaultItem } from "./models";
import { PageHeading, Field, IconButton, Empty, Confirm } from "./shared";
import { workspaceSupabaseService } from "./supabase-service";

const types = [
  { key: "credential", label: "Credentials", icon: LockKeyhole },
  { key: "document", label: "Documents", icon: FileText },
  { key: "link", label: "Important links", icon: Link2 },
  { key: "instruction", label: "Instructions", icon: StickyNote },
] as const;

export function VaultView({
  projectId = null,
  embedded = false,
}: {
  projectId?: string | null;
  embedded?: boolean;
}) {
  const { data, uploadVaultFiles, deleteVault } = useWorkspace();
  const [project, setProject] = useState(projectId ?? "All projects");
  const [tab, setTab] = useState<VaultItem["type"]>("credential");
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<VaultItem | "new" | null>(null);
  const [remove, setRemove] = useState<VaultItem | null>(null);
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [document, setDocument] = useState<VaultItem | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const list = data.vault.filter(
    (v) =>
      (!projectId || v.projectId === projectId) &&
      (project === "All projects" || v.projectId === project) &&
      v.type === tab &&
      `${v.name} ${v.notes} ${v.username}`.toLowerCase().includes(search.toLowerCase()),
  );

  const destination = projectId ?? (project === "All projects" ? data.projects[0]?.id : project);

  async function handleUpload(files: FileList | null) {
    if (!files || !destination) return;
    setUploading(true);
    try {
      await uploadVaultFiles(destination, files);
    } finally {
      setUploading(false);
    }
  }

  async function toggleReveal(id: string) {
    if (id in revealed) {
      setRevealed((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return;
    }
    setBusyId(id);
    try {
      const secret = await workspaceSupabaseService.revealVaultSecret(id);
      setRevealed((prev) => ({ ...prev, [id]: secret }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not decrypt credential.");
    } finally {
      setBusyId(null);
    }
  }

  async function copySecret(id: string) {
    setBusyId(id);
    try {
      const secret = revealed[id] ?? (await workspaceSupabaseService.revealVaultSecret(id));
      await navigator.clipboard.writeText(secret);
      toast.success("Password copied");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not copy password.");
    } finally {
      setBusyId(null);
    }
  }

  async function openDocument(item: VaultItem) {
    if (!item.filePath) {
      setDocument(item);
      return;
    }
    setBusyId(item.id);
    try {
      const signedUrl = await workspaceSupabaseService.getSignedDocumentUrl(item.filePath);
      window.open(signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not generate download link.");
    } finally {
      setBusyId(null);
    }
  }

  const title = types.find((t) => t.key === tab)?.label ?? "Vault";

  return (
    <>
      {!embedded && (
        <PageHeading
          title="Project Vault"
          description="Everything important, organized by project."
        >
          <Button
            className="subtle-button"
            onClick={() => setEditor("new")}
            disabled={!data.projects.length}
          >
            <Plus />
            Add item
          </Button>
        </PageHeading>
      )}
      <div className="vault-disclaimer">
        <ShieldCheck />
        <div>
          <strong>Encrypted vault & private storage.</strong> Credentials are encrypted server-side
          with AES-256-GCM and masked by default. Uploaded files are stored in a private Supabase
          bucket accessible only to your account via signed links.
        </div>
      </div>
      <div className="tabs">
        {types.map((t) => (
          <Button
            variant="ghost"
            className={`tab ${tab === t.key ? "selected" : ""}`}
            key={t.key}
            onClick={() => setTab(t.key)}
          >
            <t.icon />
            {t.label}
          </Button>
        ))}
      </div>
      <div className="filters">
        <input
          className="field-input search-field"
          placeholder={`Search ${title.toLowerCase()}...`}
          aria-label="Search vault"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {!projectId && (
          <select
            className="field-input"
            aria-label="Vault project"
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
        )}
        <div className="ml-auto flex gap-2">
          {tab === "document" && (
            <Button
              variant="outline"
              disabled={!destination || uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? <LoaderCircle className="animate-spin" /> : <Upload />}
              {uploading ? "Uploading..." : "Upload files"}
            </Button>
          )}
          {embedded && (
            <Button onClick={() => setEditor("new")}>
              <Plus />
              Add item
            </Button>
          )}
        </div>
        <input
          type="file"
          className="hidden"
          ref={fileRef}
          multiple
          onChange={(e) => {
            void handleUpload(e.target.files);
            e.target.value = "";
          }}
          aria-label="Upload documents"
        />
      </div>
      {list.length ? (
        <div className="vault-grid">
          {list.map((v) => {
            const Icon = types.find((t) => t.key === v.type)?.icon ?? FileText;
            const isRevealed = v.id in revealed;
            const isBusy = busyId === v.id;
            return (
              <article className="vault-item" key={v.id}>
                <div className="vault-item-heading">
                  <Icon />
                  <h3>{v.name}</h3>
                  <IconButton
                    label={`Edit ${v.name}`}
                    className="ml-auto"
                    onClick={() => setEditor(v)}
                  >
                    <Pencil />
                  </IconButton>
                </div>
                {v.type === "credential" ? (
                  <>
                    <p>{v.username || "No username set"}</p>
                    <div className="vault-secret">
                      <span>{isRevealed ? revealed[v.id] : "••••••••••••"}</span>
                      <div className="flex">
                        <IconButton
                          label={isRevealed ? "Hide password" : "Show password"}
                          onClick={() => {
                            if (!isBusy) void toggleReveal(v.id);
                          }}
                        >
                          {isBusy ? (
                            <LoaderCircle className="animate-spin" />
                          ) : isRevealed ? (
                            <EyeOff />
                          ) : (
                            <Eye />
                          )}
                        </IconButton>
                        <IconButton
                          label="Copy password"
                          onClick={() => {
                            if (!isBusy) void copySecret(v.id);
                          }}
                        >
                          <Copy />
                        </IconButton>
                      </div>
                    </div>
                  </>
                ) : v.type === "document" ? (
                  <p>
                    {v.size}
                    {v.uploaded ? ` · Uploaded ${v.uploaded}` : ""}
                  </p>
                ) : null}
                <p>{v.notes}</p>
                {v.url && (
                  <a href={v.url} target="_blank" rel="noreferrer" className="text-link mt-3">
                    Open link
                    <ExternalLink />
                  </a>
                )}
                {v.type === "document" && (
                  <Button
                    variant="link"
                    className="!px-0 !text-xs"
                    disabled={isBusy}
                    onClick={() => void openDocument(v)}
                  >
                    {isBusy ? (
                      <LoaderCircle className="animate-spin" />
                    ) : v.filePath ? (
                      <Download />
                    ) : (
                      <ExternalLink />
                    )}
                    {v.filePath ? "Download file" : "File details"}
                  </Button>
                )}
                <div className="vault-item-actions">
                  <span>{data.projects.find((p) => p.id === v.projectId)?.name}</span>
                  <IconButton label={`Remove ${v.name}`} onClick={() => setRemove(v)}>
                    <Trash2 />
                  </IconButton>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty
          title={`No ${title.toLowerCase()} yet`}
          description="Keep the important details together with your project."
        />
      )}
      {editor && (
        <VaultEditor
          item={editor === "new" ? null : editor}
          type={tab}
          projectId={destination ?? null}
          onClose={() => {
            setEditor(null);
            setRevealed({});
          }}
        />
      )}
      {remove && (
        <Confirm
          title={`Remove ${remove.name}?`}
          description="This vault item and any associated stored file or encrypted secret will be permanently deleted."
          onConfirm={() => deleteVault(remove.id)}
          onClose={() => setRemove(null)}
        />
      )}
      {document && (
        <Dialog open onOpenChange={() => setDocument(null)}>
          <DialogContent className="modal-content">
            <DialogTitle>{document.name}</DialogTitle>
            <DialogDescription>{document.size}</DialogDescription>
            <p className="text-xs text-muted-foreground leading-6">
              {document.notes || "No file stored in Storage for this metadata entry."}
            </p>
            <Button variant="outline" onClick={() => setDocument(null)}>
              Close
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

function VaultEditor({
  item,
  type,
  projectId,
  onClose,
}: {
  item: VaultItem | null;
  type: VaultItem["type"];
  projectId: string | null;
  onClose: () => void;
}) {
  const { data, saveVault } = useWorkspace();
  const [kind, setKind] = useState(item?.type ?? type);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const val = (k: string) => String(f.get(k) ?? "").trim();
    const passwordValue = String(f.get("password") ?? "");

    setBusy(true);
    setError("");
    try {
      await saveVault(
        {
          id: item?.id ?? crypto.randomUUID(),
          type: kind,
          projectId: val("projectId"),
          name: val("name"),
          url: val("url"),
          username: kind === "credential" ? val("username") : "",
          notes: val("notes"),
          size: item?.size ?? "",
          ...(item?.filePath ? { filePath: item.filePath } : {}),
          ...(item?.fileMimeType ? { fileMimeType: item.fileMimeType } : {}),
          ...(kind === "document"
            ? {
                uploaded: item?.uploaded ?? dateOffset(0),
                fileCategory: item?.fileCategory ?? "Project documents",
              }
            : {}),
        },
        kind === "credential" && passwordValue ? passwordValue : undefined,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save vault item.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="modal-content">
        <DialogTitle>{item ? "Edit vault item" : "Add to project vault"}</DialogTitle>
        <DialogDescription>
          Credentials are encrypted server-side. Never share passwords in plain notes.
        </DialogDescription>
        <form onSubmit={submit}>
          <div className="form-grid">
            <Field label="Project" full>
              <select
                name="projectId"
                className="field-input"
                required
                defaultValue={item?.projectId ?? projectId ?? data.projects[0]?.id}
              >
                {data.projects.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Item type" full>
              <select
                className="field-input"
                value={kind}
                onChange={(e) => setKind(e.target.value as VaultItem["type"])}
              >
                {types.map((t) => (
                  <option value={t.key} key={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={kind === "credential" ? "Platform name" : "Title / file name"} full>
              <input name="name" required className="field-input" defaultValue={item?.name} />
            </Field>
            {(kind === "credential" || kind === "link") && (
              <Field label="URL" full>
                <input
                  name="url"
                  type="url"
                  className="field-input"
                  defaultValue={item?.url}
                  placeholder="https://example.com"
                  required={kind === "link"}
                />
              </Field>
            )}
            {kind === "credential" && (
              <>
                <Field label="Username / email" full>
                  <input
                    name="username"
                    className="field-input"
                    required
                    defaultValue={item?.username}
                    placeholder="account@example.com"
                  />
                </Field>
                <Field
                  label={item ? "New password (leave blank to keep existing)" : "Password"}
                  full
                >
                  <input
                    name="password"
                    className="field-input"
                    type="password"
                    required={!item}
                    autoComplete="new-password"
                    placeholder={item ? "••••••••••••" : "Enter password to encrypt"}
                  />
                </Field>
              </>
            )}
            <Field label={kind === "instruction" ? "Special instructions" : "Notes"} full>
              <textarea
                className="field-input"
                name="notes"
                defaultValue={item?.notes}
                required={kind === "instruction"}
              />
            </Field>
          </div>
          {error && (
            <p className="error-text mt-3" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!data.projects.length || busy}>
              {busy ? <LoaderCircle className="animate-spin" /> : <Check />}
              {busy ? "Saving..." : "Save item"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
