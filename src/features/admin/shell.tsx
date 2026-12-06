import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  Library,
  SlidersHorizontal,
  Bell,
  CalendarClock,
  LockKeyhole,
  Files,
  History,
  Settings,
  UserRound,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  ChevronDown,
  ArrowUpRight,
  LogOut,
  ShieldCheck,
  FlaskConical,
  Search,
  Sun,
  Moon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Brand, IconButton, TaskEditor } from "../workspace/shared";
import { useWorkspace } from "../workspace/store";
import { type Task } from "../workspace/models";
import { adminNotifications } from "./models";
import { useAdmin } from "./store";
export const adminNavigation = [
  {
    title: "Dashboard",
    to: "/backend/dashboard" as const,
    icon: LayoutDashboard,
    group: "OVERVIEW",
  },
  {
    title: "Project Management",
    to: "/backend/projects" as const,
    icon: FolderKanban,
    group: "MANAGEMENT",
  },
  { title: "Task Management", to: "/backend/tasks" as const, icon: ListTodo },
  { title: "Task Templates", to: "/backend/task-templates" as const, icon: Library },
  { title: "Categories & Targets", to: "/backend/categories" as const, icon: SlidersHorizontal },
  { title: "Notifications", to: "/backend/notifications" as const, icon: Bell },
  { title: "Report Schedules", to: "/backend/reports" as const, icon: CalendarClock },
  { title: "Project Vault", to: "/backend/vault" as const, icon: LockKeyhole },
  { title: "File Management", to: "/backend/files" as const, icon: Files },
  { title: "Activity Logs", to: "/backend/activity-logs" as const, icon: History, group: "SYSTEM" },
  { title: "Application Settings", to: "/backend/settings" as const, icon: Settings },
  { title: "Admin Profile", to: "/backend/profile" as const, icon: UserRound },
];
export function AdminBrand() {
  const { admin } = useAdmin();
  return (
    <div className="admin-brand">
      {admin.settings.logo || admin.settings.name !== "NWP" ? (
        <div className="brand">
          {admin.settings.logo ? (
            <img
              src={admin.settings.logo}
              className="brand-mark object-contain"
              alt="Application logo"
            />
          ) : (
            <div className="brand-mark">
              <img src="/nwp-icon.webp" alt="NWP logo" className="brand-mark-img" />
            </div>
          )}
          <div className="brand-text">
            <div className="brand-name">{admin.settings.name}</div>
            <div className="brand-subtitle">{admin.settings.tagline}</div>
          </div>
        </div>
      ) : (
        <Brand />
      )}
      <span className="admin-label">ADMIN</span>
    </div>
  );
}
export function AdminShell({ children }: { children: ReactNode }) {
  const { admin, setAdmin, session, ready, signOut } = useAdmin();
  const { data } = useWorkspace();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [account, setAccount] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [task, setTask] = useState<Task | null>(null);
  const notifications = adminNotifications(data, admin.settings).filter(
    (n) => !data.readNotifications.includes(n.id),
  );
  useEffect(() => {
    if (ready && !session && path !== "/backend" && path !== "/backend/")
      void navigate({ to: "/backend", replace: true });
  }, [ready, session, path, navigate]);
  useEffect(() => {
    setMobile(false);
    setAccount(false);
    setSearch(false);
  }, [path]);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (session && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch(true);
      }
      if (e.key === "Escape") {
        setMobile(false);
        setAccount(false);
      }
    };
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, [session]);
  const logOut = () => {
    signOut();
    void navigate({ to: "/backend", replace: true });
  };
  if (path === "/backend" || path === "/backend/") return <>{children}</>;
  if (!ready || !session)
    return (
      <div className="loading-workspace">
        <Brand />
      </div>
    );
  const title = adminNavigation.find((n) => n.to === path)?.title ?? "Admin";
  const initials = admin.profile.name
    .split(" ")
    .slice(0, 2)
    .map((v) => v[0])
    .join("");
  const q = query.toLowerCase().trim();
  const results = q
    ? adminNavigation.filter((n) => n.title.toLowerCase().includes(q))
    : adminNavigation;
  const projects = q
    ? data.projects.filter((p) => `${p.name} ${p.client} ${p.website}`.toLowerCase().includes(q))
    : [];
  const tasks = q
    ? data.tasks.filter((t) => `${t.title} ${t.notes}`.toLowerCase().includes(q)).slice(0, 5)
    : [];
  return (
    <div
      className={`admin-layout ${collapsed ? "admin-collapsed" : ""} ${mobile ? "admin-mobile-open" : ""}`}
    >
      <div className="mobile-scrim" onClick={() => setMobile(false)} />
      <aside className="admin-sidebar">
        <AdminBrand />
        <div className="admin-environment">
          <ShieldCheck />
          <span>Control panel</span>
          <span>DEMO</span>
        </div>
        <nav className="admin-nav">
          {adminNavigation.map((n) => (
            <div key={n.to}>
              {n.group && <div className="admin-nav-group">{n.group}</div>}
              <Link to={n.to} className={path === n.to ? "active" : ""} title={n.title}>
                <n.icon />
                <span>{n.title}</span>
                {n.title === "Project Management" && (
                  <span className="admin-nav-count">{data.projects.length}</span>
                )}
                {n.title === "Notifications" && notifications.length > 0 && (
                  <span className="admin-nav-count">{notifications.length}</span>
                )}
              </Link>
            </div>
          ))}
        </nav>
        <div className="admin-sidebar-footer">
          <Link to="/" className="admin-return">
            <ArrowUpRight />
            Open workspace
          </Link>
          <div className="admin-profile-row">
            {admin.profile.avatar ? (
              <img src={admin.profile.avatar} className="avatar" alt="Admin profile" />
            ) : (
              <div className="avatar">{initials}</div>
            )}
            <div className="admin-profile-text">
              <strong>{admin.profile.name}</strong>
              <small>Administrator</small>
            </div>
            <IconButton label="Sign out of admin" className="ml-auto" onClick={logOut}>
              <LogOut />
            </IconButton>
          </div>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="breadcrumb">
            <IconButton
              label={collapsed ? "Expand admin sidebar" : "Toggle admin sidebar"}
              onClick={() => {
                if (window.innerWidth <= 760) setMobile(!mobile);
                else setCollapsed(!collapsed);
              }}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </IconButton>
            <span className="admin-crumb">Control panel</span>
            <ChevronRight className="admin-crumb" />
            <strong>{title}</strong>
          </div>
          <div className="header-actions">
            <Button
              variant="ghost"
              className="search-trigger"
              aria-label="Search admin"
              onClick={() => {
                setQuery("");
                setSearch(true);
              }}
            >
              <Search />
              <span>Search control panel...</span>
              <kbd>⌘ K</kbd>
            </Button>
            <span className="admin-demo-badge">
              <FlaskConical />
              Demo environment
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Admin notifications"
              title="Notifications"
              className="notification-button"
              asChild
            >
              <Link to="/backend/notifications">
                <Bell />
                {notifications.length > 0 && (
                  <span className="notification-dot">
                    {notifications.length > 9 ? "9+" : notifications.length}
                  </span>
                )}
              </Link>
            </Button>
            <Button
              variant="ghost"
              aria-label="Admin account menu"
              className="px-1"
              onClick={() => setAccount(!account)}
            >
              <div className="avatar">{initials}</div>
              <ChevronDown />
            </Button>
          </div>
        </header>
        <main className="admin-page">
          {children}
          <footer className="admin-footer">
            <span>© {new Date().getFullYear()} NWP · Administration</span>
            <span>Frontend demo · No live services connected</span>
          </footer>
        </main>
      </div>
      {account && (
        <div className="profile-popover">
          <Button variant="ghost" asChild>
            <Link to="/backend/profile">
              <UserRound />
              Admin profile
            </Link>
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              setAdmin((a) => ({
                ...a,
                settings: { ...a.settings, theme: a.settings.theme === "light" ? "dark" : "light" },
              }))
            }
          >
            {admin.settings.theme === "light" ? <Moon /> : <Sun />}
            {admin.settings.theme === "light" ? "Dark appearance" : "Light appearance"}
          </Button>
          <Button variant="ghost" onClick={logOut}>
            <LogOut />
            Sign out
          </Button>
        </div>
      )}
      {search && (
        <Dialog open onOpenChange={setSearch}>
          <DialogContent className="modal-content">
            <DialogTitle>Search control panel</DialogTitle>
            <DialogDescription>Pages, projects and tasks across NWP.</DialogDescription>
            <input
              className="field-input"
              aria-label="Admin global search"
              placeholder="Search pages, projects or tasks..."
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="max-h-96 overflow-auto">
              {results.map((n) => (
                <Button
                  variant="ghost"
                  className="search-result"
                  key={n.to}
                  onClick={() => {
                    setSearch(false);
                    void navigate({ to: n.to });
                  }}
                >
                  <div>
                    <strong>{n.title}</strong>
                    <small>Admin page</small>
                  </div>
                  <ArrowUpRight />
                </Button>
              ))}
              {projects.map((p) => (
                <Button
                  variant="ghost"
                  className="search-result"
                  key={p.id}
                  onClick={() => {
                    setSearch(false);
                    void navigate({ to: "/backend/projects", search: { project: p.id } });
                  }}
                >
                  <div>
                    <strong>{p.name}</strong>
                    <small>Project · {p.client}</small>
                  </div>
                  <ArrowUpRight />
                </Button>
              ))}
              {tasks.map((t) => (
                <Button
                  variant="ghost"
                  className="search-result"
                  key={t.id}
                  onClick={() => {
                    setSearch(false);
                    setTask(t);
                  }}
                >
                  <div>
                    <strong>{t.title}</strong>
                    <small>Task</small>
                  </div>
                  <ArrowUpRight />
                </Button>
              ))}
              {!results.length && !projects.length && !tasks.length && (
                <div className="empty-state">No matches found.</div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
      {task && <TaskEditor task={task} projectId={null} onClose={() => setTask(null)} />}
    </div>
  );
}
