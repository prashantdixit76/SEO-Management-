import { useEffect, useRef, useState } from "react";
import { Upload, FileText, Eye, Trash2, History, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useWorkspace } from "../workspace/store";
import { PageHeading, IconButton, Confirm, Empty, Badge, formatDate } from "../workspace/shared";
import { dateOffset, type VaultItem } from "../workspace/models";
import { fileType, bytesFromSize } from "./models";
export function AdminFiles() {
  const { data, saveVault, deleteVault } = useWorkspace();
  const [search, setSearch] = useState("");
  const [project, setProject] = useState("All projects");
  const [type, setType] = useState("All types");
  const [destination, setDestination] = useState(data.projects[0]?.id ?? "");
  const [category, setCategory] = useState("Project documents");
  const [remove, setRemove] = useState<VaultItem | null>(null);
  const [preview, setPreview] = useState<VaultItem | null>(null);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const urls = useRef<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  const documents = data.vault.filter((v) => v.type === "document");
  const types = [...new Set(documents.map((v) => fileType(v.name)))];
  const list = documents.filter(
    (v) =>
      (project === "All projects" || v.projectId === project) &&
      (type === "All types" || fileType(v.name) === type) &&
      `${v.name} ${v.fileCategory ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  );
  function upload(files: FileList | null) {
    if (!files || !destination) return;
    Array.from(files).forEach((file) => {
      const id = crypto.randomUUID();
      if (file.type.startsWith("image/") || file.type === "application/pdf") {
        const url = URL.createObjectURL(file);
        urls.current.push(url);
        setPreviews((p) => ({ ...p, [id]: url }));
      }
      saveVault({
        id,
        projectId: destination,
        type: "document",
        name: file.name,
        size: `${(file.size / 1024).toFixed(1)} KB`,
        url: "",
        username: "",
        uploaded: dateOffset(0),
        fileCategory: category,
        notes:
          "Simulated upload. Only metadata is persisted; file preview is available during this browser session.",
      });
    });
  }
  return (
    <>
      <PageHeading
        title="File Management"
        description="A centralized view of project documents and file records."
      />
      <div
        className="admin-file-drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files);
        }}
      >
        <Upload />
        <strong>Keep your project files together</strong>
        <p>
          Simulated uploads · File metadata stays on this device. New image and PDF previews last
          for this session.
        </p>
        <div className="admin-file-controls">
          <select
            className="field-input"
            aria-label="Upload destination project"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          >
            {data.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            className="field-input"
            aria-label="Upload file category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {["Project documents", "Brand assets", "Reports", "SEO research", "Development"].map(
              (c) => (
                <option key={c}>{c}</option>
              ),
            )}
          </select>
          <Button disabled={!destination} onClick={() => input.current?.click()}>
            <Upload />
            Choose files
          </Button>
        </div>
        <input
          type="file"
          multiple
          hidden
          ref={input}
          aria-label="Admin file upload"
          onChange={(e) => {
            upload(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      <div className="filters">
        <input
          className="field-input search-field"
          aria-label="Admin file search"
          placeholder="Search files..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="field-input"
          aria-label="Admin file project filter"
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
          aria-label="Admin file type filter"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option>All types</option>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="admin-table-wrap">
        {list.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>FILE NAME</th>
                <th>PROJECT</th>
                <th>TYPE</th>
                <th>SIZE</th>
                <th>UPLOADED</th>
                <th>CATEGORY</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {list.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div className="flex gap-2 items-center">
                      <FileText size={16} className="text-primary" />
                      <strong className="text-xs font-medium">{v.name}</strong>
                    </div>
                  </td>
                  <td>{data.projects.find((p) => p.id === v.projectId)?.name}</td>
                  <td>
                    <Badge value={fileType(v.name)} />
                  </td>
                  <td>{v.size || "—"}</td>
                  <td>{v.uploaded ? formatDate(v.uploaded, true) : "Demo record"}</td>
                  <td>{v.fileCategory ?? "Project documents"}</td>
                  <td>
                    <div className="admin-actions">
                      <IconButton label={`Preview ${v.name}`} onClick={() => setPreview(v)}>
                        <Eye />
                      </IconButton>
                      <IconButton label={`Delete file ${v.name}`} onClick={() => setRemove(v)}>
                        <Trash2 />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="No matching files" />
        )}
        <div className="admin-table-footer">
          <span>{list.length} files</span>
          <span>
            {(list.reduce((sum, v) => sum + bytesFromSize(v.size), 0) / 1048576).toFixed(2)} MB of
            simulated file records
          </span>
        </div>
      </div>
      {remove && (
        <Confirm
          title={`Delete ${remove.name}?`}
          description="This removes the file metadata from the shared demo vault. No remote file storage is connected."
          onConfirm={() => deleteVault(remove.id)}
          onClose={() => setRemove(null)}
        />
      )}
      {preview && (
        <Dialog open onOpenChange={() => setPreview(null)}>
          <DialogContent className="modal-content admin-wide-dialog">
            <DialogTitle>{preview.name}</DialogTitle>
            <DialogDescription>
              {preview.size} · {data.projects.find((p) => p.id === preview.projectId)?.name}
            </DialogDescription>
            {previews[preview.id] ? (
              fileType(preview.name) === "PDF" ? (
                <iframe
                  title="PDF preview"
                  src={previews[preview.id]}
                  className="w-full h-80 border rounded-md"
                />
              ) : (
                <img className="admin-preview" src={previews[preview.id]} alt={preview.name} />
              )
            ) : (
              <div className="admin-note">
                <Info />
                No file content is available for this record. Upload a sample image or PDF to
                preview it during this session. No files are stored remotely.
              </div>
            )}
            <Button variant="outline" onClick={() => setPreview(null)}>
              Close preview
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
export function AdminActivity() {
  const { data } = useWorkspace();
  const [search, setSearch] = useState("");
  const [project, setProject] = useState("All projects");
  const [type, setType] = useState("All types");
  const [period, setPeriod] = useState("All time");
  const list = data.activities
    .filter(
      (a) =>
        (project === "All projects" || a.projectId === project) &&
        (type === "All types" || a.kind === type) &&
        (period === "All time" ||
          Date.now() - new Date(a.date).getTime() < Number(period) * 86400000) &&
        `${a.text} ${data.projects.find((p) => p.id === a.projectId)?.name ?? "Application"}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <PageHeading
        title="Activity Logs"
        description="A clear history of demo changes across the application."
      />
      <div className="filters">
        <input
          className="field-input search-field"
          aria-label="Search activity logs"
          placeholder="Search activities..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="field-input"
          aria-label="Activity project filter"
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
          aria-label="Activity type filter"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option>All types</option>
          {["project", "task", "report", "file", "template", "settings"].map((t) => (
            <option key={t} value={t}>
              {t[0]?.toUpperCase()}
              {t.slice(1)}
            </option>
          ))}
        </select>
        <select
          className="field-input"
          aria-label="Activity period filter"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        >
          <option>All time</option>
          <option value="1">Last 24 hours</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
      </div>
      <div className="admin-table-wrap">
        {list.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>ACTIVITY</th>
                <th>RELATED PROJECT</th>
                <th>DATE</th>
                <th>TIME</th>
                <th>ACTIVITY TYPE</th>
              </tr>
            </thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div className="flex gap-2 items-center">
                      <History size={14} className="text-muted-foreground" />
                      {a.text}
                    </div>
                  </td>
                  <td>{data.projects.find((p) => p.id === a.projectId)?.name ?? "Application"}</td>
                  <td>
                    {new Date(a.date).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </td>
                  <td>
                    {new Date(a.date).toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </td>
                  <td>
                    <Badge value={a.kind} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty title="No activities found" />
        )}
        <div className="admin-table-footer">
          <span>{list.length} recorded activities</span>
          <span>Demo activity history</span>
        </div>
      </div>
    </>
  );
}
