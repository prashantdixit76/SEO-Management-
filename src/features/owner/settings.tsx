import { useEffect, useState, type FormEvent } from "react";
import { ShieldCheck, Check, Sun, Moon, Monitor, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { setCachedTheme, themeOptions, type ThemePreference } from "@/lib/theme";
import { PageHeading, Field } from "../workspace/shared";
import { useOwner } from "./store";
import { ownerSupabaseService } from "./supabase-service";

export function OwnerProfile() {
  const { data, session, refresh } = useOwner();
  const [name, setName] = useState(data.profile.name);
  const [email, setEmail] = useState(data.profile.contactEmail);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(data.profile.name);
    setEmail(data.profile.contactEmail);
  }, [data.profile.name, data.profile.contactEmail]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      await ownerSupabaseService.updateSettings({
        owner_name: name.trim(),
        contact_email: email.trim(),
      });
      await refresh();
      toast.success("Owner profile saved separately from CRM profiles");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save owner profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeading
        title="Admin Profile"
        description="The single platform owner’s independent profile."
      />
      <section className="settings-section owner-settings">
        <div className="flex items-center gap-4 mb-7">
          <div className="avatar !w-16 !h-16 !text-xl">
            {data.profile.name
              .split(" ")
              .slice(0, 2)
              .map((n) => n[0])
              .join("")}
          </div>
          <div>
            <h2>{data.profile.name}</h2>
            <p>Platform owner · Supabase verified</p>
          </div>
        </div>
        <form onSubmit={save}>
          <Field label="Full Name">
            <input
              className="field-input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Contact Email">
            <input
              className="field-input"
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Owner Auth Email">
            <input
              className="field-input"
              readOnly
              value={session?.email ?? data.profile.contactEmail}
            />
          </Field>
          <div className="form-actions">
            <Button type="submit" disabled={saving}>
              {saving ? <LoaderCircle className="animate-spin" /> : <Check />}
              Save profile
            </Button>
          </div>
        </form>
        <div className="owner-access-note mt-6">
          <ShieldCheck />
          <div>
            <strong>One owner account</strong>
            <p>Changing contact details does not change your Supabase Auth login email.</p>
          </div>
        </div>
      </section>
    </>
  );
}

export function OwnerSettings() {
  const { data, refresh } = useOwner();
  const [busy, setBusy] = useState(false);

  const update = async (changes: {
    theme?: ThemePreference;
    request_notifications?: boolean;
    account_notifications?: boolean;
  }) => {
    setBusy(true);
    try {
      if (changes.theme) setCachedTheme("owner", changes.theme);
      await ownerSupabaseService.updateSettings(changes);
      await refresh();
      toast.success("Owner preferences saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save owner preferences.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeading
        title="Admin Settings"
        description="Owner preferences and platform access policy."
      />
      <section className="settings-section owner-settings">
        <h2>Appearance</h2>
        <div className="settings-row">
          <div>
            <h3>Owner panel theme</h3>
            <p>Independent from regular-user workspace preferences.</p>
          </div>
          <div className="view-toggle !ml-0">
            {themeOptions.map(({ value, label }) => (
              <Button
                variant="ghost"
                disabled={busy}
                className={data.profile.theme === value ? "selected" : ""}
                key={value}
                onClick={() => void update({ theme: value })}
              >
                {value === "light" ? <Sun /> : value === "dark" ? <Moon /> : <Monitor />}
                {label}
              </Button>
            ))}
          </div>
        </div>
        <h2 className="mt-6">Owner preferences</h2>
        <div className="settings-row">
          <div>
            <h3>Registration request badge</h3>
            <p>Pending requests in the owner navigation.</p>
          </div>
          <Switch
            aria-label="Registration request badge"
            disabled={busy}
            checked={data.settings.requestNotifications}
            onCheckedChange={(v) => void update({ request_notifications: v })}
          />
        </div>
        <div className="settings-row">
          <div>
            <h3>Account activity on dashboard</h3>
            <p>Include account-control events in recent activity.</p>
          </div>
          <Switch
            aria-label="Account activity on dashboard"
            disabled={busy}
            checked={data.settings.accountNotifications}
            onCheckedChange={(v) => void update({ account_notifications: v })}
          />
        </div>
        <h2 className="mt-6">Access policy</h2>
        <div className="settings-row">
          <div>
            <h3>Registration requires owner approval</h3>
            <p>Automatic public account creation is disabled.</p>
          </div>
          <span className="badge active">Required</span>
        </div>
        <div className="settings-row">
          <div>
            <h3>Authorized platform owners</h3>
            <p>Enforced by PostgreSQL unique index and server verification.</p>
          </div>
          <strong>1</strong>
        </div>
        <div className="owner-access-note mt-6">
          <ShieldCheck />
          <div>
            <strong>Supabase backend active</strong>
            <p>
              Owner verification, account provisioning, PostgreSQL RLS, and server-side Auth
              operations are active and enforced.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
