import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  UserRoundCheck,
  ShieldCheck,
  History,
  UserRound,
  Settings,
  LogOut,
  ArrowUpRight,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  applyDocumentTheme,
  getCachedTheme,
  setCachedTheme,
  subscribeSystemTheme,
} from "@/lib/theme";
import { Brand, IconButton } from "../workspace/shared";
import { useOwner } from "./store";
import { ownerSupabaseService } from "./supabase-service";

export const ownerNavigation = [
  { title: "Dashboard", to: "/admin/dashboard" as const, icon: LayoutDashboard, group: "PLATFORM" },
  { title: "User Management", to: "/admin/users" as const, icon: Users },
  { title: "Registration Requests", to: "/admin/requests" as const, icon: UserRoundCheck },
  { title: "Account Management", to: "/admin/accounts" as const, icon: ShieldCheck },
  { title: "Activity Logs", to: "/admin/activity-logs" as const, icon: History, group: "OWNER" },
  { title: "Admin Profile", to: "/admin/profile" as const, icon: UserRound },
  { title: "Settings", to: "/admin/settings" as const, icon: Settings },
];

export function OwnerShell({ children }: { children: ReactNode }) {
  const { data, ready, session } = useOwner();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);

  useEffect(() => setMobile(false), [path]);

  useEffect(() => {
    if (!path.startsWith("/admin")) return;
    const activeTheme = session ? data.profile.theme : getCachedTheme("owner");
    if (session) setCachedTheme("owner", data.profile.theme);
    applyDocumentTheme(activeTheme);
    return subscribeSystemTheme(activeTheme, () => applyDocumentTheme(activeTheme));
  }, [path, session, data.profile.theme]);

  useEffect(() => {
    if (ready && !session && path !== "/admin" && path !== "/admin/") {
      void navigate({ to: "/admin", replace: true });
    }
  }, [ready, session, path, navigate]);

  if (path === "/admin" || path === "/admin/") return <>{children}</>;

  if (!ready || !session) {
    return (
      <div className="loading-workspace">
        <Brand />
      </div>
    );
  }

  const signOut = () => {
    void ownerSupabaseService.signOut().then(() => {
      void navigate({ to: "/admin", replace: true });
    });
  };

  return (
    <div
      className={`admin-layout owner-layout ${collapsed ? "admin-collapsed" : ""} ${mobile ? "admin-mobile-open" : ""}`}
    >
      <div className="mobile-scrim" onClick={() => setMobile(false)} />
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <Brand />
          <span className="admin-label">OWNER</span>
        </div>
        <div className="admin-environment">
          <ShieldCheck />
          <span>Platform owner</span>
          <span>LIVE</span>
        </div>
        <nav className="admin-nav" aria-label="Owner navigation">
          {ownerNavigation.map((n) => (
            <div key={n.to}>
              {n.group && <div className="admin-nav-group">{n.group}</div>}
              <Link to={n.to} className={path === n.to ? "active" : ""} title={n.title}>
                <n.icon />
                <span>{n.title}</span>
                {n.to === "/admin/requests" && data.settings.requestNotifications && (
                  <span className="admin-nav-count">
                    {data.requests.filter((r) => r.status === "Pending").length}
                  </span>
                )}
              </Link>
            </div>
          ))}
        </nav>
        <div className="admin-sidebar-footer">
          <Button variant="ghost" className="owner-logout" onClick={signOut}>
            <LogOut />
            <span>Logout</span>
          </Button>
          <Link to="/" className="admin-return">
            <ArrowUpRight />
            Main CRM
          </Link>
          <div className="admin-profile-row">
            <div className="avatar">
              {data.profile.name
                .split(" ")
                .slice(0, 2)
                .map((n) => n[0])
                .join("")}
            </div>
            <div className="admin-profile-text">
              <strong>{data.profile.name}</strong>
              <small>Single platform owner</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="breadcrumb">
            <IconButton
              label="Toggle owner sidebar"
              onClick={() =>
                window.innerWidth <= 760 ? setMobile(!mobile) : setCollapsed(!collapsed)
              }
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </IconButton>
            <span className="admin-crumb">Owner panel</span>
            <ChevronRight className="admin-crumb" />
            <strong>{ownerNavigation.find((n) => n.to === path)?.title}</strong>
          </div>
          <div className="header-actions">
            <span className="admin-demo-badge">
              <ShieldCheck />
              Supabase Auth & RLS
            </span>
            <Button
              variant="ghost"
              size="icon"
              title="Owner profile"
              aria-label="Owner profile"
              asChild
            >
              <Link to="/admin/profile">
                <UserRound />
              </Link>
            </Button>
            <IconButton label="Logout" onClick={signOut}>
              <LogOut />
            </IconButton>
          </div>
        </header>
        <main className="admin-page">
          {children}
          <footer className="admin-footer">
            <span>© {new Date().getFullYear()} NWP · Platform ownership</span>
            <span>Single-owner Supabase authorization active</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
