import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  UserRound,
  Palette,
  Bell,
  ListTodo,
  Check,
  Sun,
  Moon,
  Monitor,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { setCachedTheme, themeOptions } from "@/lib/theme";
import { useWorkspace } from "./store";
import { priorities, taskStatuses, type Profile } from "./models";
import { Brand, PageHeading, Field, IconButton } from "./shared";
import { JoinRequestForm } from "../owner/join-request";
import { workspaceSupabaseService } from "./supabase-service";

export function AuthView() {
  const { signIn, ready, session } = useWorkspace();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [forgot, setForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetDone, setResetDone] = useState(false);
  const [join, setJoin] = useState(false);

  useEffect(() => {
    if (ready && session) void navigate({ to: "/", replace: true });
  }, [ready, session, navigate]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const f = new FormData(e.currentTarget);
    try {
      await signIn(
        String(f.get("email") ?? ""),
        String(f.get("password") ?? ""),
        f.has("remember"),
      );
      toast.success("Welcome back to your NWP workspace");
      void navigate({ to: "/", replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function submitReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResetBusy(true);
    setResetError("");
    try {
      await workspaceSupabaseService.requestPasswordReset(resetEmail);
      setResetDone(true);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : "Could not send password reset email.");
    } finally {
      setResetBusy(false);
    }
  }

  return (
    <div className="login-page">
      <section className="login-brand-panel">
        <Brand />
        <div className="login-intro">
          <h1>
            Your projects.
            <br />
            Your progress.
            <br />
            <span>Your workspace.</span>
          </h1>
          <p>
            A little clarity for every project. Keep your work moving, one meaningful step at a
            time.
          </p>
          <div className="login-mini-projects">
            <div className="login-mini-project">
              <span className="project-icon color-rose">BC</span>
              <span>Bloom & Co.</span>
              <span>Organic growth</span>
            </div>
            <div className="login-mini-project">
              <span className="project-icon color-teal">ND</span>
              <span>Northstar Dental</span>
              <span>Local SEO</span>
            </div>
          </div>
        </div>
        <small>NWP — Your Complete Workspace</small>
      </section>
      <section className="login-form-panel">
        <div className="login-form">
          <h2>Welcome back.</h2>
          <p>Sign in to your personal NWP workspace.</p>
          <form onSubmit={submit}>
            <Field label="Email / Login ID">
              <input
                className="field-input"
                name="email"
                type="text"
                placeholder="Email address or login ID"
                required
                autoComplete="username"
              />
            </Field>
            <Field label="Password">
              <div className="password-field">
                <input
                  className="field-input"
                  name="password"
                  type={show ? "text" : "password"}
                  placeholder="Enter your password"
                  minLength={6}
                  required
                  autoComplete="current-password"
                />
                <IconButton
                  label={show ? "Hide password" : "Show password"}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </IconButton>
              </div>
            </Field>
            <div className="login-options">
              <label>
                <input type="checkbox" name="remember" />
                Remember me
              </label>
              <Button
                variant="link"
                className="!p-0 !h-auto !text-[11px]"
                type="button"
                onClick={() => setForgot(true)}
              >
                Forgot password?
              </Button>
            </div>
            {error && (
              <p className="error-text mb-4" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" className="sign-in" disabled={loading}>
              {loading ? <LoaderCircle className="animate-spin" /> : null}
              {loading ? "Signing in..." : "Sign in"}
              {!loading && <ArrowRight />}
            </Button>
          </form>
          <div className="login-divider">NEED WORKSPACE ACCESS?</div>
          <Button className="sign-in" variant="outline" onClick={() => setJoin(true)}>
            Request access
            <ArrowRight />
          </Button>
          <div className="login-note">
            Approved accounts only. New access requests require platform owner approval before
            signing in.
          </div>
        </div>
      </section>
      {forgot && (
        <Dialog open onOpenChange={setForgot}>
          <DialogContent className="modal-content">
            <DialogTitle>Forgot your password?</DialogTitle>
            <DialogDescription>
              Enter your account email and we will send you a secure password reset link.
            </DialogDescription>
            {resetDone ? (
              <p className="text-xs text-muted-foreground leading-6">
                If an account matches that email, a password reset link has been sent. Follow the
                link in your email to set a new password.
              </p>
            ) : (
              <form onSubmit={submitReset}>
                <Field label="Email address">
                  <input
                    className="field-input"
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </Field>
                {resetError && (
                  <p role="alert" className="error-text mt-3">
                    {resetError}
                  </p>
                )}
                <div className="form-actions">
                  <Button type="submit" disabled={resetBusy}>
                    {resetBusy && <LoaderCircle className="animate-spin" />}
                    Send reset link
                  </Button>
                </div>
              </form>
            )}
            <Button
              variant="outline"
              onClick={() => {
                setForgot(false);
                setResetDone(false);
                setResetError("");
              }}
            >
              Back to sign in
            </Button>
          </DialogContent>
        </Dialog>
      )}
      {join && <JoinRequestForm onClose={() => setJoin(false)} />}
    </div>
  );
}

export function SettingsView() {
  const { data, updateProfile, signOut } = useWorkspace();
  const navigate = useNavigate();
  const [tab, setTab] = useState("Profile");
  const [name, setName] = useState(data.profile.name);
  const [role, setRole] = useState(data.profile.role);

  useEffect(() => {
    setName(data.profile.name);
    setRole(data.profile.role);
  }, [data.profile.name, data.profile.role]);

  const sections = [
    { label: "Profile", icon: UserRound },
    { label: "Appearance", icon: Palette },
    { label: "Notifications", icon: Bell },
    { label: "Task defaults", icon: ListTodo },
  ];

  function update(changes: Partial<Profile>) {
    if (changes.theme) setCachedTheme("crm", changes.theme);
    updateProfile(changes);
  }

  return (
    <>
      <PageHeading title="Settings" description="Make this workspace your own." />
      <div className="settings-layout">
        <nav className="settings-nav">
          {sections.map((s) => (
            <Button
              variant="ghost"
              className={tab === s.label ? "selected" : ""}
              key={s.label}
              onClick={() => setTab(s.label)}
            >
              <s.icon />
              {s.label}
            </Button>
          ))}
        </nav>
        <section className="settings-section">
          {tab === "Profile" ? (
            <>
              <h2>Personal profile</h2>
              <p>Your account, your workspace.</p>
              <div className="flex items-center gap-4 mb-7">
                <div className="avatar !h-16 !w-16 !text-xl">
                  {data.profile.name
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")}
                </div>
                <div>
                  <strong className="text-sm">{data.profile.name}</strong>
                  <p className="text-muted-foreground text-xs mt-1">
                    Personal workspace · Supabase synced
                  </p>
                </div>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!name.trim()) return;
                  update({ name: name.trim(), role: role.trim() });
                }}
              >
                <div className="form-grid">
                  <Field label="Display name" full>
                    <input
                      className="field-input"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={50}
                    />
                  </Field>
                  <Field label="Email address (managed by account)" full>
                    <input
                      className="field-input"
                      type="email"
                      readOnly
                      value={data.profile.email}
                    />
                  </Field>
                  <Field label="Role / profession" full>
                    <input
                      className="field-input"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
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
              <div className="settings-row mt-6">
                <div>
                  <h3>Workspace session</h3>
                  <p>All changes sync automatically to your isolated Supabase account.</p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    void signOut().then(() => {
                      void navigate({ to: "/auth", replace: true });
                    });
                  }}
                >
                  <LogOut />
                  Sign out
                </Button>
              </div>
            </>
          ) : tab === "Appearance" ? (
            <>
              <h2>Appearance</h2>
              <p>A comfortable view for the way you work.</p>
              <div className="settings-row">
                <div>
                  <h3>Workspace theme</h3>
                  <p>Choose your preferred appearance.</p>
                </div>
                <div className="view-toggle !ml-0">
                  {themeOptions.map(({ value, label }) => (
                    <Button
                      key={value}
                      variant="ghost"
                      className={data.profile.theme === value ? "selected" : ""}
                      onClick={() => update({ theme: value })}
                    >
                      {value === "light" ? <Sun /> : value === "dark" ? <Moon /> : <Monitor />}
                      {label}
                    </Button>
                  ))}
                </div>
              </div>
            </>
          ) : tab === "Notifications" ? (
            <>
              <h2>Notification preferences</h2>
              <p>Choose what deserves your attention.</p>
              <div className="settings-row">
                <div>
                  <h3>Tasks & project deadlines</h3>
                  <p>Upcoming deadlines, overdue tasks and project health.</p>
                </div>
                <Switch
                  aria-label="Task and project notifications"
                  checked={data.profile.deadlines}
                  onCheckedChange={(v) => update({ deadlines: v })}
                />
              </div>
              <div className="settings-row">
                <div>
                  <h3>Monthly report reminders</h3>
                  <p>Reminders for the reports you prepare manually.</p>
                </div>
                <Switch
                  aria-label="Report notifications"
                  checked={data.profile.reports}
                  onCheckedChange={(v) => update({ reports: v })}
                />
              </div>
            </>
          ) : (
            <>
              <h2>Default task settings</h2>
              <p>A starting point for new tasks. You can change each task individually.</p>
              <div className="settings-row">
                <div>
                  <h3>Default priority</h3>
                  <p>The priority assigned when you create a task.</p>
                </div>
                <select
                  className="field-input !w-36"
                  aria-label="Default task priority"
                  value={data.profile.defaultPriority}
                  onChange={(e) =>
                    update({ defaultPriority: e.target.value as Profile["defaultPriority"] })
                  }
                >
                  {priorities.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="settings-row">
                <div>
                  <h3>Default status</h3>
                  <p>The starting status for new tasks.</p>
                </div>
                <select
                  className="field-input !w-36"
                  aria-label="Default task status"
                  value={data.profile.defaultStatus}
                  onChange={(e) =>
                    update({ defaultStatus: e.target.value as Profile["defaultStatus"] })
                  }
                >
                  {taskStatuses
                    .filter((s) => s !== "Completed")
                    .map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                </select>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
