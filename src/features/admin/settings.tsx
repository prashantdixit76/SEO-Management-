import { useRef, useState, type FormEvent } from "react";
import {
  Check,
  Upload,
  Download,
  RotateCcw,
  Database,
  ShieldAlert,
  Sun,
  Moon,
  KeyRound,
  Eye,
  EyeOff,
  UserRound,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useWorkspace } from "../workspace/store";
import { createDemoData } from "../workspace/models";
import { PageHeading, Field, IconButton } from "../workspace/shared";
import { useAdmin } from "./store";
import { createAdminData } from "./models";
function readImage(file: File, done: (url: string) => void) {
  if (!file.type.startsWith("image/") || file.size > 2 * 1048576) {
    toast.error("Choose an image smaller than 2 MB.");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === "string") done(reader.result);
  };
  reader.onerror = () => toast.error("The image could not be read.");
  reader.readAsDataURL(file);
}
export function AdminSettings() {
  const { admin, setAdmin, log } = useAdmin();
  const { data, setData } = useWorkspace();
  const [tab, setTab] = useState("General");
  const [name, setName] = useState(admin.settings.name);
  const [tagline, setTagline] = useState(admin.settings.tagline);
  const [reset, setReset] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const logo = useRef<HTMLInputElement>(null);
  function exportData() {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            { version: 1, exportedAt: new Date().toISOString(), workspace: data, admin },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "nwp-demo-export.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    log("Exported demo application data", "settings");
    toast.success("Demo data exported");
  }
  return (
    <>
      <PageHeading
        title="Application Settings"
        description="Configure your application and manage its demo data."
      />
      <div className="tabs">
        {["General", "Notifications", "Data management", "Integration status"].map((t) => (
          <Button
            variant="ghost"
            className={`tab ${tab === t ? "selected" : ""}`}
            key={t}
            onClick={() => setTab(t)}
          >
            {t}
          </Button>
        ))}
      </div>
      <section className="admin-settings-section">
        {tab === "General" ? (
          <>
            <h2>Application identity</h2>
            <p>Control-panel branding and preferences.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAdmin((a) => ({
                  ...a,
                  settings: { ...a.settings, name: name.trim(), tagline: tagline.trim() },
                }));
                log("Updated application settings", "settings");
                toast.success("Application settings saved");
              }}
            >
              <div className="form-grid mt-6">
                <Field label="Application name" full>
                  <input
                    className="field-input"
                    required
                    value={name}
                    maxLength={50}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
                <Field label="Tagline" full>
                  <input
                    className="field-input"
                    value={tagline}
                    maxLength={100}
                    onChange={(e) => setTagline(e.target.value)}
                  />
                </Field>
              </div>
              <div className="settings-row">
                <div>
                  <h3>Application logo</h3>
                  <p>Image only · up to 2 MB · saved in this browser</p>
                </div>
                <div className="flex items-center gap-3">
                  {admin.settings.logo && (
                    <img
                      src={admin.settings.logo}
                      className="h-10 w-10 object-contain"
                      alt="Application logo"
                    />
                  )}
                  <Button type="button" variant="outline" onClick={() => logo.current?.click()}>
                    <Upload />
                    Upload logo
                  </Button>
                  {admin.settings.logo && (
                    <IconButton
                      label="Remove custom logo"
                      onClick={() => {
                        setAdmin((a) => ({ ...a, settings: { ...a.settings, logo: "" } }));
                        log("Removed application logo", "settings");
                      }}
                    >
                      <Trash2 />
                    </IconButton>
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  ref={logo}
                  aria-label="Application logo upload"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file)
                      readImage(file, (url) => {
                        setAdmin((a) => ({ ...a, settings: { ...a.settings, logo: url } }));
                        log("Updated application logo", "settings");
                        toast.success("Demo logo saved");
                      });
                    e.target.value = "";
                  }}
                />
              </div>
              <div className="settings-row">
                <div>
                  <h3>Default admin theme</h3>
                  <p>Your regular workspace appearance stays unchanged.</p>
                </div>
                <div className="view-toggle !ml-0">
                  <Button
                    type="button"
                    variant="ghost"
                    className={admin.settings.theme === "light" ? "selected" : ""}
                    onClick={() =>
                      setAdmin((a) => ({ ...a, settings: { ...a.settings, theme: "light" } }))
                    }
                  >
                    <Sun />
                    Light
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className={admin.settings.theme === "dark" ? "selected" : ""}
                    onClick={() =>
                      setAdmin((a) => ({ ...a, settings: { ...a.settings, theme: "dark" } }))
                    }
                  >
                    <Moon />
                    Dark
                  </Button>
                </div>
              </div>
              <div className="form-actions">
                <Button type="submit">
                  <Check />
                  Save settings
                </Button>
              </div>
            </form>
          </>
        ) : tab === "Notifications" ? (
          <>
            <h2>Reminder configuration</h2>
            <p>Configure the simulated admin notification center.</p>
            {(
              [
                {
                  key: "taskReminders",
                  label: "Task reminders",
                  detail: "Approaching due dates and overdue tasks.",
                },
                {
                  key: "deadlineReminders",
                  label: "Project deadline reminders",
                  detail: "Project deadlines and attention alerts.",
                },
                {
                  key: "reportReminders",
                  label: "Monthly report reminders",
                  detail: "Reports are never generated or sent automatically.",
                },
              ] as const
            ).map((p) => (
              <div className="settings-row" key={p.key}>
                <div>
                  <h3>{p.label}</h3>
                  <p>{p.detail}</p>
                </div>
                <Switch
                  aria-label={p.label}
                  checked={admin.settings[p.key]}
                  onCheckedChange={(v) => {
                    setAdmin((a) => ({ ...a, settings: { ...a.settings, [p.key]: v } }));
                    log(`Updated ${p.label.toLowerCase()}`, "settings");
                    toast.success("Reminder preference saved");
                  }}
                />
              </div>
            ))}
          </>
        ) : tab === "Data management" ? (
          <>
            <h2>Demo data</h2>
            <p>
              Data is stored on this device and shared by the regular workspace and admin panel.
            </p>
            <div className="settings-row">
              <div>
                <h3>Export demo data</h3>
                <p>Download projects, tasks, schedules, metadata and preferences as JSON.</p>
              </div>
              <Button variant="outline" onClick={exportData}>
                <Download />
                Export data
              </Button>
            </div>
            <div className="settings-row">
              <div>
                <h3>Reset demo data</h3>
                <p>Replace both experiences’ data with the original demo sample.</p>
              </div>
              <Button variant="destructive" onClick={() => setReset(true)}>
                <RotateCcw />
                Reset demo
              </Button>
            </div>
            <div className="admin-note mt-5">
              <ShieldAlert />
              Vault credentials are dummy-only. No passwords or service secrets are included in the
              export.
            </div>
          </>
        ) : (
          <>
            <h2>Backend integration status</h2>
            <p>No live database, authentication or storage service is connected.</p>
            <div className="settings-row">
              <div>
                <h3>Authentication</h3>
                <p>Frontend demo session only. Real authorization is not configured.</p>
              </div>
              <span className="badge">Not connected</span>
            </div>
            <div className="settings-row">
              <div>
                <h3>Database</h3>
                <p>Browser demo persistence. Ready for a future data-service adapter.</p>
              </div>
              <span className="badge">Not connected</span>
            </div>
            <div className="settings-row">
              <div>
                <h3>File storage</h3>
                <p>Simulated uploads, with temporary previews.</p>
              </div>
              <span className="badge">Not connected</span>
            </div>
            <div className="settings-row">
              <div>
                <h3>Connection configuration</h3>
                <p>
                  Configuration is reserved for your future integration. Never enter private service
                  keys in browser forms.
                </p>
              </div>
              <span className="badge pending">Awaiting integration</span>
            </div>
          </>
        )}
      </section>
      {reset && (
        <Dialog open onOpenChange={setReset}>
          <DialogContent className="modal-content">
            <DialogTitle>Reset all demo data?</DialogTitle>
            <DialogDescription>
              This replaces projects, tasks, templates, reports, vault metadata and preferences in
              both demo experiences. Your demo session remains signed in. This cannot be undone.
            </DialogDescription>
            <Field label="Type RESET to confirm">
              <input
                className="field-input"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                autoComplete="off"
              />
            </Field>
            <div className="form-actions">
              <Button variant="outline" onClick={() => setReset(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={confirmation !== "RESET"}
                onClick={() => {
                  setData(createDemoData());
                  setAdmin(createAdminData());
                  setName("NWP");
                  setTagline("Your Complete Workspace");
                  setReset(false);
                  setConfirmation("");
                  toast.success("Original demo data restored");
                }}
              >
                <RotateCcw />
                Reset demo data
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
export function AdminProfile() {
  const { admin, setAdmin, log, session } = useAdmin();
  const [name, setName] = useState(admin.profile.name);
  const [email, setEmail] = useState(admin.profile.email);
  const [password, setPassword] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const image = useRef<HTMLInputElement>(null);
  function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("new") !== f.get("confirm")) {
      setError("The passwords do not match.");
      return;
    }
    setError("");
    setPassword(false);
    toast.info("Demo preview complete. No password was stored or changed.");
  }
  return (
    <>
      <PageHeading
        title="Admin Profile"
        description="Your separate control-panel account and preferences."
      />
      <section className="admin-settings-section">
        <div className="flex items-center gap-4 mb-7">
          {admin.profile.avatar ? (
            <img
              src={admin.profile.avatar}
              className="admin-image-avatar"
              alt="Admin profile image"
            />
          ) : (
            <div className="avatar !w-14 !h-14 !text-lg">
              {admin.profile.name
                .split(" ")
                .slice(0, 2)
                .map((w) => w[0])
                .join("")}
            </div>
          )}
          <div>
            <strong className="text-sm">{admin.profile.name}</strong>
            <p className="text-xs text-muted-foreground mt-1">Administrator · Demo account</p>
          </div>
          <Button variant="outline" className="ml-auto" onClick={() => image.current?.click()}>
            <Upload />
            Change image
          </Button>
          <input
            type="file"
            accept="image/*"
            hidden
            ref={image}
            aria-label="Admin profile image upload"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file)
                readImage(file, (url) => {
                  setAdmin((a) => ({ ...a, profile: { ...a.profile, avatar: url } }));
                  log("Updated admin profile image", "settings");
                  toast.success("Profile image saved");
                });
              e.target.value = "";
            }}
          />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAdmin((a) => ({ ...a, profile: { ...a.profile, name: name.trim(), email } }));
            log("Updated admin profile", "settings");
            toast.success("Admin profile saved");
          }}
        >
          <div className="form-grid">
            <Field label="Admin name" full>
              <input
                className="field-input"
                required
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="Admin profile email" full>
              <input
                className="field-input"
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
          </div>
          <div className="form-actions">
            <Button type="submit">
              <Check />
              Save profile
            </Button>
          </div>
        </form>
        <div className="settings-row">
          <div>
            <h3>Profile image</h3>
            <p>Use a demo image smaller than 2 MB.</p>
          </div>
          <Button
            variant="outline"
            disabled={!admin.profile.avatar}
            onClick={() => {
              setAdmin((a) => ({ ...a, profile: { ...a.profile, avatar: "" } }));
              log("Removed admin profile image", "settings");
            }}
          >
            Remove image
          </Button>
        </div>
        <div className="settings-row">
          <div>
            <h3>Password</h3>
            <p>Preview only. No actual password is stored or changed.</p>
          </div>
          <Button variant="outline" onClick={() => setPassword(true)}>
            <KeyRound />
            Change password
          </Button>
        </div>
        <div className="settings-row">
          <div>
            <h3>Current demo session</h3>
            <p>{session?.email ?? "Not signed in"} · separate from the main workspace</p>
          </div>
          <span className="badge pending">Demo only</span>
        </div>
      </section>
      {password && (
        <Dialog open onOpenChange={setPassword}>
          <DialogContent className="modal-content">
            <DialogTitle>Change admin password</DialogTitle>
            <DialogDescription>
              Prototype form only. Use made-up values. No password is saved or updated.
            </DialogDescription>
            <form onSubmit={changePassword}>
              <Field label="Current demo password">
                <input
                  className="field-input mb-4"
                  name="current"
                  type={show ? "text" : "password"}
                  required
                  minLength={6}
                />
              </Field>
              <Field label="New demo password">
                <input
                  className="field-input mb-4"
                  name="new"
                  type={show ? "text" : "password"}
                  required
                  minLength={6}
                />
              </Field>
              <Field label="Confirm new demo password">
                <input
                  className="field-input"
                  name="confirm"
                  type={show ? "text" : "password"}
                  required
                  minLength={6}
                />
              </Field>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-3"
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
                {show ? "Hide passwords" : "Show passwords"}
              </Button>
              {error && <p className="error-text">{error}</p>}
              <div className="form-actions">
                <Button type="button" variant="outline" onClick={() => setPassword(false)}>
                  Cancel
                </Button>
                <Button type="submit">Preview password change</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
