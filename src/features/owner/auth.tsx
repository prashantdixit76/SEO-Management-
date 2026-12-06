import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ShieldCheck, ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Brand, Field, IconButton } from "../workspace/shared";
import { ownerSupabaseService } from "./supabase-service";
import { getCrmSupabase } from "@/lib/supabase";

export function OwnerLogin() {
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [forgot, setForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let mounted = true;
    void ownerSupabaseService.verifySession().then((session) => {
      if (mounted && session) void navigate({ to: "/admin/dashboard", replace: true });
    });
    return () => {
      mounted = false;
    };
  }, [navigate]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    setError("");
    try {
      await ownerSupabaseService.signIn(
        String(f.get("login")),
        String(f.get("password")),
        f.has("remember"),
      );
      toast.success("Signed in as platform owner");
      void navigate({ to: "/admin/dashboard", replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  async function submitForgot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResetBusy(true);
    setResetError("");
    try {
      await ownerSupabaseService.requestOwnerPasswordReset(resetEmail);
      setSent(true);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : "Could not send recovery email.");
    } finally {
      setResetBusy(false);
    }
  }

  return (
    <div className="admin-login">
      <header className="admin-login-header">
        <div className="flex items-center gap-3">
          <Brand />
          <span className="badge active">OWNER</span>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/">
            Main CRM <ArrowRight />
          </Link>
        </Button>
      </header>
      <section className="admin-login-content">
        <div className="admin-login-heading-icon">
          <img src="/nwp-icon.webp" alt="NWP logo" className="brand-mark-img" />
        </div>
        <h1>Owner Admin Login</h1>
        <p>Next Work Platform · Platform ownership</p>
        <form onSubmit={submit}>
          <Field label="Email / Login ID">
            <input
              className="field-input"
              name="login"
              autoComplete="username"
              required
              placeholder="Owner email or login ID"
            />
          </Field>
          <Field label="Password">
            <div className="password-field">
              <input
                className="field-input"
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="Enter owner password"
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
              Remember Me
            </label>
            <Button
              variant="link"
              type="button"
              className="!p-0 !h-auto !text-[11px]"
              onClick={() => setForgot(true)}
            >
              Forgot Password?
            </Button>
          </div>
          {error && (
            <p className="error-text mb-4" role="alert">
              {error}
            </p>
          )}
          <Button className="sign-in" type="submit" disabled={loading}>
            {loading ? <LoaderCircle className="animate-spin" /> : <ShieldCheck />}
            {loading ? "Signing in…" : "Secure Login"}
            {!loading && <ArrowRight />}
          </Button>
        </form>
        <div className="admin-login-note">
          <strong>Single platform owner access.</strong>
          <p className="mt-2">
            Only the provisioned platform owner account can sign in here. Regular CRM accounts are
            rejected automatically by the server.
          </p>
        </div>
      </section>
      <footer className="admin-login-footer">
        <span>NWP — Your Complete Workspace</span>
        <span>One owner · Independent CRM accounts</span>
      </footer>
      {forgot && (
        <Dialog open onOpenChange={setForgot}>
          <DialogContent className="modal-content">
            <DialogTitle>Owner account recovery</DialogTitle>
            <DialogDescription>
              Enter your owner email address to receive a password reset link.
            </DialogDescription>
            {sent ? (
              <p className="text-sm text-muted-foreground">
                If that email matches the owner account, a password reset link has been sent. Check
                your inbox.
              </p>
            ) : (
              <form onSubmit={submitForgot}>
                <Field label="Owner email">
                  <input
                    className="field-input"
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="owner@yourdomain.com"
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
                    Send recovery link
                  </Button>
                </div>
              </form>
            )}
            <Button
              variant="outline"
              onClick={() => {
                setForgot(false);
                setSent(false);
                setResetError("");
              }}
            >
              Back to owner login
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

export function DemoRecovery({ token: _legacyToken }: { token: string }) {
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [ready, setReady] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    let active = true;
    const client = getCrmSupabase();

    async function resolveSession() {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        const tokenHash = params.get("token_hash");
        const type = params.get("type");

        if (code) {
          const { error: exchangeErr } = await client.auth.exchangeCodeForSession(code);
          if (exchangeErr) throw exchangeErr;
        } else if (tokenHash && (type === "recovery" || type === "invite" || type === "email")) {
          const { error: otpErr } = await client.auth.verifyOtp({
            token_hash: tokenHash,
            type,
          });
          if (otpErr) throw otpErr;
        }

        const { data } = await client.auth.getSession();
        if (active) {
          setReady(Boolean(data.session));
          if (!data.session) {
            setError(
              "This link is invalid or has expired. Request a new invitation or reset email.",
            );
          }
        }
      } catch (err) {
        if (active) {
          setReady(false);
          setError(
            err instanceof Error
              ? err.message
              : "This recovery or invitation link is invalid or expired.",
          );
        }
      } finally {
        if (active) setChecking(false);
      }
    }

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if ((event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") && session && active) {
        setReady(true);
        setError("");
        setChecking(false);
      }
    });

    void resolveSession();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== f.get("confirm")) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await ownerSupabaseService.completePasswordSetup(password);
      toast.success("Password saved. You can now sign in.");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-login">
      <header className="admin-login-header">
        <Brand />
      </header>
      <section className="admin-login-content">
        <h1>{done ? "Password updated" : "Set your password"}</h1>
        <p>Choose a strong password (at least 8 characters) for your NWP account.</p>
        {done ? (
          <Button className="sign-in" asChild>
            <Link to="/auth">
              Continue to sign in <ArrowRight />
            </Link>
          </Button>
        ) : checking ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="animate-spin" size={16} />
            Verifying your link…
          </div>
        ) : ready ? (
          <form onSubmit={submit}>
            <Field label="New password">
              <div className="password-field">
                <input
                  className="field-input"
                  name="password"
                  type={show ? "text" : "password"}
                  minLength={8}
                  required
                  autoComplete="new-password"
                />
                <IconButton
                  label={show ? "Hide password" : "Show password"}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </IconButton>
              </div>
            </Field>
            <Field label="Confirm password">
              <input
                className="field-input"
                name="confirm"
                type="password"
                minLength={8}
                required
                autoComplete="new-password"
              />
            </Field>
            {error && (
              <p role="alert" className="error-text mb-4">
                {error}
              </p>
            )}
            <Button className="sign-in" disabled={busy} type="submit">
              {busy && <LoaderCircle className="animate-spin" />}
              Save password
            </Button>
          </form>
        ) : (
          <div className="space-y-4">
            <p role="alert" className="error-text">
              {error || "This link has no valid recovery session. Ask the owner for a new link."}
            </p>
            <Button variant="outline" asChild>
              <Link to="/auth">Back to CRM login</Link>
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
