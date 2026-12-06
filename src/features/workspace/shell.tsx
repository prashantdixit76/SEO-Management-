import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  CalendarDays,
  Bell,
  LockKeyhole,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  ChevronRight,
  Search,
  LogOut,
  CheckCheck,
  X,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  applyDocumentTheme,
  getCachedTheme,
  setCachedTheme,
  subscribeSystemTheme,
} from "@/lib/theme";
import { Brand, IconButton, projectLink, TaskEditor } from "./shared";
import { useWorkspace } from "./store";
import { getNotifications, type Task } from "./models";
import { AuthView } from "./settings-auth";
const navigation = [
  { title: "Overview", to: "/" as const, icon: LayoutDashboard },
  { title: "Projects", to: "/projects" as const, icon: FolderKanban },
  { title: "My Tasks", to: "/tasks" as const, icon: ListTodo },
  { title: "Calendar", to: "/calendar" as const, icon: CalendarDays },
  { title: "Reports & Reminders", to: "/reports" as const, icon: Bell },
  { title: "Project Vault", to: "/vault" as const, icon: LockKeyhole },
  { title: "Settings", to: "/settings" as const, icon: Settings },
];
export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { data, ready, error, session, signOut, markNotificationsRead, clearNotifications } =
    useWorkspace();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [notices, setNotices] = useState(false);
  const [profileMenu, setProfileMenu] = useState(false);
  const [task, setTask] = useState<Task | null>(null);
  const notifications = getNotifications(data);
  const unread = notifications.filter((n) => !data.readNotifications.includes(n.id)).length;
  useEffect(() => {
    if (
      ready &&
      !session &&
      path !== "/" &&
      path !== "/auth" &&
      path !== "/reset-password" &&
      !path.startsWith("/backend") &&
      !path.startsWith("/admin")
    )
      void navigate({ to: "/auth", replace: true });
  }, [ready, session, path, navigate]);
  useEffect(() => {
    if (path.startsWith("/admin") || path.startsWith("/backend")) return;
    const activeTheme = session ? data.profile.theme : getCachedTheme("crm");
    if (session) setCachedTheme("crm", data.profile.theme);
    applyDocumentTheme(activeTheme);
    return subscribeSystemTheme(activeTheme, () => applyDocumentTheme(activeTheme));
  }, [path, session, data.profile.theme]);
  useEffect(() => {
    setMobile(false);
    setProfileMenu(false);
    setNotices(false);
  }, [path]);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (session && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuery("");
        setSearch(true);
      }
      if (event.key === "Escape") {
        setNotices(false);
        setProfileMenu(false);
        setMobile(false);
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [session]);
  const logOut = () => {
    void signOut().then(() => {
      setProfileMenu(false);
      void navigate({ to: "/auth", replace: true });
    });
  };
  if (
    path === "/auth" ||
    path === "/reset-password" ||
    path.startsWith("/backend") ||
    path.startsWith("/admin")
  )
    return <>{children}</>;
  if (ready && !session && path === "/") return <AuthView />;
  if (!ready || !session)
    return (
      <div className="loading-workspace">
        <Brand />
      </div>
    );
  const page =
    navigation.find((n) => (n.to === "/" ? path === "/" : path.startsWith(n.to)))?.title ??
    "Workspace";
  const q = query.trim().toLowerCase();
  const projects = q
    ? data.projects
        .filter((p) =>
          `${p.name} ${p.client} ${p.website} ${p.notes} ${p.description}`
            .toLowerCase()
            .includes(q),
        )
        .slice(0, 8)
    : [];
  const tasks = q
    ? data.tasks
        .filter((t) => `${t.title} ${t.notes} ${t.description}`.toLowerCase().includes(q))
        .slice(0, 8)
    : [];
  return (
    <div className={`workspace ${collapsed ? "collapsed" : ""} ${mobile ? "mobile-open" : ""}`}>
      <div className="mobile-scrim" onClick={() => setMobile(false)} />
      <aside className="sidebar">
        <Brand />
        <div className="workspace-picker">
          <span className="workspace-initial">P</span>
          <span>Personal workspace</span>
          <ChevronDown size={13} className="ml-auto text-muted-foreground" />
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="nav-items">
          {navigation.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              title={n.title}
              className={`nav-item ${(n.to === "/" ? path === "/" : path.startsWith(n.to)) ? "active" : ""}`}
            >
              <n.icon />
              <span>{n.title}</span>
              {n.title === "Projects" && <span className="nav-count">{data.projects.length}</span>}
              {n.title === "My Tasks" && (
                <span className="nav-count">
                  {data.tasks.filter((t) => t.status !== "Completed").length}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="workspace-status">
            <span className="status-dot" />
            Your personal workspace<small>Supabase · Synced across devices</small>
          </div>
          <div className="sidebar-profile">
            <div className="avatar">
              {data.profile.name
                .split(" ")
                .map((w) => w[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div className="profile-text">
              <strong>{data.profile.name}</strong>
              <small>Personal account</small>
            </div>
            <IconButton label="Sign out" onClick={logOut} className="ml-auto">
              <LogOut size={15} />
            </IconButton>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <IconButton
              label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => {
                if (window.innerWidth < 761) setMobile(!mobile);
                else setCollapsed(!collapsed);
              }}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </IconButton>
            <span className="workspace-crumb">Workspace</span>
            <ChevronRight className="workspace-crumb" />
            <strong>{page}</strong>
          </div>
          <div className="header-actions">
            <Button
              variant="ghost"
              className="search-trigger"
              onClick={() => {
                setQuery("");
                setSearch(true);
              }}
              aria-label="Search workspace"
            >
              <Search />
              <span>Search anything...</span>
              <kbd>⌘ K</kbd>
            </Button>
            <span className="header-date">
              {new Date().toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <IconButton
              label="Notifications"
              onClick={() => {
                setNotices(!notices);
                setProfileMenu(false);
              }}
              className="notification-button"
            >
              <Bell />
              {unread > 0 && <span className="notification-dot">{unread > 9 ? "9+" : unread}</span>}
            </IconButton>
            <Button
              variant="ghost"
              onClick={() => {
                setProfileMenu(!profileMenu);
                setNotices(false);
              }}
              aria-label="Account menu"
              className="px-1"
            >
              <div className="avatar">
                {data.profile.name
                  .split(" ")
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join("")}
              </div>
              <ChevronDown className="text-muted-foreground" />
            </Button>
          </div>
        </header>
        <main className="page">
          {error && (
            <div className="vault-disclaimer mb-4" role="alert">
              <div>
                <strong>Sync error:</strong> {error}
              </div>
            </div>
          )}
          {children}
          <footer className="workspace-footer">
            <span>© {new Date().getFullYear()} NWP · Next Work Platform</span>
            <span>
              <span className="status-dot" />
              Your complete workspace
            </span>
          </footer>
        </main>
      </div>
      {profileMenu && (
        <div className="profile-popover">
          <Button variant="ghost" asChild>
            <Link to="/settings">
              <Settings />
              Account settings
            </Link>
          </Button>
          <Button variant="ghost" onClick={logOut}>
            <LogOut />
            Sign out
          </Button>
        </div>
      )}
      {notices && (
        <div className="notification-panel">
          <div className="panel-heading">
            <h2>
              Notifications <span className="badge active">{unread} new</span>
            </h2>
            <IconButton label="Close notifications" onClick={() => setNotices(false)}>
              <X />
            </IconButton>
          </div>
          <div className="flex justify-between px-4 pb-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markNotificationsRead(notifications.map((n) => n.id))}
            >
              <CheckCheck />
              Mark all as read
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => clearNotifications(notifications.map((n) => n.id))}
            >
              Clear all
            </Button>
          </div>
          {notifications.length ? (
            notifications.map((n) => (
              <div
                className={`notification-item ${data.readNotifications.includes(n.id) ? "" : "unread"}`}
                key={n.id}
              >
                <Bell />
                <Button
                  variant="ghost"
                  className="search-result"
                  onClick={() => {
                    markNotificationsRead([n.id]);
                    setNotices(false);
                    const target = data.tasks.find((t) => t.id === n.taskId);
                    if (target) setTask(target);
                    else void navigate(projectLink(n.projectId));
                  }}
                >
                  <div>
                    <strong>{n.title}</strong>
                    <small>{n.detail}</small>
                  </div>
                </Button>
                <IconButton label="Mark as read" onClick={() => markNotificationsRead([n.id])}>
                  <CheckCheck />
                </IconButton>
              </div>
            ))
          ) : (
            <div className="empty-state">You're all caught up.</div>
          )}
        </div>
      )}
      {search && (
        <Dialog open onOpenChange={setSearch}>
          <DialogContent className="modal-content">
            <DialogTitle>Search your workspace</DialogTitle>
            <DialogDescription>Projects, tasks, websites, clients and notes.</DialogDescription>
            <input
              autoFocus
              className="field-input"
              placeholder="Search anything..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Global search"
            />
            <div className="max-h-96 overflow-auto">
              {projects.map((p) => (
                <Button
                  variant="ghost"
                  className="search-result"
                  key={p.id}
                  onClick={() => {
                    setSearch(false);
                    void navigate(projectLink(p.id));
                  }}
                >
                  <div>
                    <strong>{p.name}</strong>
                    <small>
                      Project · {p.client} · {p.website}
                    </small>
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
                    <small>Task · {data.projects.find((p) => p.id === t.projectId)?.name}</small>
                  </div>
                  <ArrowUpRight />
                </Button>
              ))}
              {q && !projects.length && !tasks.length && (
                <div className="empty-state">No matches for “{query}”.</div>
              )}
              {!q && <div className="empty-state">What are you looking for?</div>}
            </div>
          </DialogContent>
        </Dialog>
      )}
      {task && <TaskEditor task={task} projectId={null} onClose={() => setTask(null)} />}
    </div>
  );
}
