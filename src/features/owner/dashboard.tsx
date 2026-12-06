import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Users,
  UserCheck,
  UserX,
  UserRoundCheck,
  UserPlus,
  Layers,
  ArrowUpRight,
  History,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeading, Badge } from "../workspace/shared";
import { useOwner } from "./store";
import { ownerStats } from "./models";
import { displayTime } from "./management";

export function OwnerDashboard() {
  const { data, loading, error } = useOwner();
  const stats = ownerStats(data);
  const items = [
    {
      label: "Total Registered Users",
      value: stats.total,
      icon: Users,
      color: "blue",
      note: "Regular CRM accounts",
    },
    {
      label: "Active Users",
      value: stats.active,
      icon: UserCheck,
      color: "green",
      note: "Currently permitted to sign in",
    },
    {
      label: "Inactive Users",
      value: stats.inactive,
      icon: UserX,
      color: "rose",
      note: "Inactive, suspended or invited",
    },
    {
      label: "Pending Registration Requests",
      value: stats.pending,
      icon: UserRoundCheck,
      color: "amber",
      note: "Awaiting your approval",
    },
    {
      label: "Recently Registered Users",
      value: stats.recent,
      icon: UserPlus,
      color: "teal",
      note: "Registered in the last 7 days",
    },
    {
      label: "Total Accounts Created",
      value: stats.created,
      icon: Layers,
      color: "violet",
      note: "Lifetime account count",
    },
  ];
  return (
    <>
      <PageHeading
        title="Owner Dashboard"
        description="Next Work Platform · User accounts and platform access"
      >
        <Button asChild>
          <Link to="/admin/users">
            <UserPlus />
            Manage users
          </Link>
        </Button>
      </PageHeading>
      {error && (
        <div className="owner-access-note mb-4" role="alert">
          <div>
            <strong>Dashboard sync error</strong>
            <p>{error}</p>
          </div>
        </div>
      )}
      <div className="admin-stats owner-stats">
        {items.map((s) => (
          <article className="admin-stat" key={s.label}>
            <div className="stat-top">
              <span>{s.label}</span>
              <span className={`stat-icon color-${s.color}`}>
                <s.icon size={17} />
              </span>
            </div>
            <div className="stat-value">{loading ? "…" : s.value}</div>
            <div className="stat-bottom">{s.note}</div>
          </article>
        ))}
      </div>
      <div className="owner-dashboard-columns">
        <section>
          <div className="owner-section-heading">
            <h2>
              <UserRoundCheck />
              Awaiting approval
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/requests">
                View requests <ArrowUpRight />
              </Link>
            </Button>
          </div>
          {data.requests
            .filter((r) => r.status === "Pending")
            .slice(0, 4)
            .map((r) => (
              <div className="owner-list-row" key={r.id}>
                <div className="avatar">
                  {r.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                <div className="min-w-0 flex-1">
                  <strong>{r.name}</strong>
                  <small>{r.email}</small>
                </div>
                <Badge value="Pending" />
              </div>
            ))}
          {!stats.pending && (
            <div className="empty-state">{loading ? "Loading…" : "No pending requests."}</div>
          )}
          <div className="owner-access-note">
            <ShieldCheck size={18} />
            <div>
              <strong>Single platform owner</strong>
              <p>Owner access is separate from all regular CRM accounts.</p>
            </div>
          </div>
        </section>
        <section>
          <div className="owner-section-heading">
            <h2>
              <History />
              Recent activity
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/activity-logs">
                All activity <ArrowUpRight />
              </Link>
            </Button>
          </div>
          {data.activities
            .filter((a) => data.settings.accountNotifications || a.kind !== "Account")
            .slice(0, 6)
            .map((a) => (
              <div className="owner-list-row" key={a.id}>
                <span className="owner-activity-icon">
                  <History size={15} />
                </span>
                <div>
                  <strong>{a.text}</strong>
                  <small>
                    {displayTime(a.date)} · {a.kind}
                  </small>
                </div>
              </div>
            ))}
          {!data.activities.length && (
            <div className="empty-state">{loading ? "Loading…" : "No activity recorded yet."}</div>
          )}
        </section>
      </div>
    </>
  );
}

export function OwnerActivity() {
  const { data, loading, error } = useOwner();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("All");
  const activities = data.activities.filter(
    (a) =>
      (kind === "All" || a.kind === kind) && a.text.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        title="Activity Logs"
        description="Registrations, approvals, account changes, password resets and sign-ins."
      />
      {error && (
        <div className="owner-access-note mb-4" role="alert">
          <div>
            <strong>Unable to load activity logs</strong>
            <p>{error}</p>
          </div>
        </div>
      )}
      <div className="owner-toolbar">
        <input
          className="field-input"
          aria-label="Search activity"
          placeholder="Search activity…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="field-input"
          aria-label="Filter activity type"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          {[
            "All",
            "Registration",
            "Approval",
            "Account",
            "Password reset",
            "Login",
            "Settings",
          ].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Activity</th>
              <th>Type</th>
              <th>Date & Time</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((a) => (
              <tr key={a.id}>
                <td>{a.text}</td>
                <td>
                  <Badge value={a.kind} />
                </td>
                <td>{displayTime(a.date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!activities.length && (
          <div className="empty-state">
            {loading ? "Loading activity…" : "No matching activity."}
          </div>
        )}
      </div>
    </>
  );
}
