import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ShieldCheck,
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  LoaderCircle,
  FlaskConical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Field, IconButton } from "../workspace/shared";
import { useAdmin } from "./store";
import { AdminBrand } from "./shell";
export function AdminLogin() {
  const { signIn, ready, session } = useAdmin();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [forgot, setForgot] = useState(false);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (ready && session) void navigate({ to: "/backend/dashboard", replace: true });
  }, [ready, session, navigate]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    setError("");
    try {
      await signIn(
        String(f.get("email") ?? ""),
        String(f.get("password") ?? ""),
        f.has("remember"),
      );
      toast.success("Signed in to the admin demo");
      void navigate({ to: "/backend/dashboard", replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to open the admin demo.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="admin-login">
      <header className="admin-login-header">
        <AdminBrand />
        <Button variant="ghost" size="sm" asChild>
          <Link to="/">
            <span className="admin-return-label">Back to workspace</span>
            <ArrowUpRight />
          </Link>
        </Button>
      </header>
      <section className="admin-login-content">
        <div className="admin-login-heading-icon">
          <img src="/nwp-icon.webp" alt="NWP logo" className="brand-mark-img" />
        </div>
        <h1>Admin sign in</h1>
        <p>
          Welcome to NWP’s control panel.
          <br />A clear view of your application, from one place.
        </p>
        <form onSubmit={submit}>
          <Field label="Admin email">
            <input
              className="field-input"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="admin@example.com"
            />
          </Field>
          <Field label="Admin password">
            <div className="password-field">
              <input
                className="field-input"
                name="password"
                type={show ? "text" : "password"}
                minLength={6}
                required
                autoComplete="current-password"
                placeholder="Enter a made-up demo password"
              />
              <IconButton
                label={show ? "Hide admin password" : "Show admin password"}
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
          <Button className="sign-in" type="submit" disabled={loading}>
            {loading ? <LoaderCircle className="animate-spin" /> : <ShieldCheck />}
            {loading ? "Signing in..." : "Sign in to admin"}
            {!loading && <ArrowRight />}
          </Button>
        </form>
        <div className="admin-login-note">
          <FlaskConical className="inline mr-1" size={12} />
          <strong>Frontend demo only.</strong> Use any valid email and a made-up password of at
          least 6 characters. No real admin authentication or authorization is connected.
        </div>
      </section>
      <footer className="admin-login-footer">
        <span>© {new Date().getFullYear()} NWP · Next Work Platform</span>
        <span>Your Complete Workspace</span>
      </footer>
      {forgot && (
        <Dialog open onOpenChange={setForgot}>
          <DialogContent className="modal-content">
            <DialogTitle>Admin password recovery</DialogTitle>
            <DialogDescription>
              Recovery is a demo preview. No email will be sent and no password will change.
            </DialogDescription>
            {sent ? (
              <p className="admin-section-copy">
                Demo request acknowledged. You can sign in with any made-up password of at least 6
                characters.
              </p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                }}
              >
                <Field label="Recovery email">
                  <input
                    className="field-input"
                    type="email"
                    required
                    placeholder="admin@example.com"
                  />
                </Field>
                <div className="form-actions">
                  <Button type="submit">Preview recovery request</Button>
                </div>
              </form>
            )}
            <Button
              variant="outline"
              onClick={() => {
                setForgot(false);
                setSent(false);
              }}
            >
              Back to admin sign in
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
