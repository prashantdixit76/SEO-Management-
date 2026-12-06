import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { getCrmSupabase } from "@/lib/supabase";
import {
  dateOffset,
  seoTemplates,
  type WorkspaceData,
  type Project,
  type Task,
  type Report,
  type VaultItem,
  type Profile,
  type TaskTemplateItem,
} from "./models";
import { emptyWorkspaceData, workspaceSupabaseService, type CrmSession } from "./supabase-service";

interface Store {
  data: WorkspaceData;
  templates: TaskTemplateItem[];
  ready: boolean;
  loading: boolean;
  error: string | null;
  session: CrmSession | null;
  setData: React.Dispatch<React.SetStateAction<WorkspaceData>>;
  refreshWorkspace: () => Promise<void>;
  signIn: (email: string, password: string, remember: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  saveProject: (p: Project) => void;
  deleteProject: (id: string) => void;
  saveTask: (t: Task) => void;
  deleteTask: (id: string) => void;
  completeTask: (id: string) => void;
  saveReport: (r: Report) => void;
  deleteReport: (id: string) => void;
  completeReport: (id: string) => void;
  saveVault: (v: VaultItem, credentialSecret?: string) => Promise<void>;
  uploadVaultFiles: (projectId: string, files: FileList | null) => Promise<void>;
  deleteVault: (id: string) => void;
  updateProfile: (changes: Partial<Profile>) => void;
  markNotificationsRead: (keys: string[]) => void;
  clearNotifications: (keys: string[]) => void;
}

const Context = createContext<Store | null>(null);

const defaultTemplateItems: TaskTemplateItem[] = seoTemplates.map((title, i) => ({
  id: `default-${i}`,
  title,
  category: "SEO",
  description: `Review and complete ${title.toLowerCase()} for this project.`,
  priority: "Medium",
  days: 7,
}));

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WorkspaceData>(emptyWorkspaceData);
  const [templates, setTemplates] = useState<TaskTemplateItem[]>(defaultTemplateItems);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<CrmSession | null>(null);

  const hydrate = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const verified = await workspaceSupabaseService.verifySession();
      if (!verified) {
        setSession(null);
        setData(emptyWorkspaceData());
        return;
      }
      setSession(verified.session);
      const loaded = await workspaceSupabaseService.loadWorkspace(
        verified.session.userId,
        verified.profile,
      );
      setData(loaded.data);
      if (loaded.templates.length) setTemplates(loaded.templates);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load workspace data.");
    } finally {
      setLoading(false);
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void hydrate();

    const client = getCrmSupabase();
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setSession(null);
        setData(emptyWorkspaceData());
        setReady(true);
      } else if (event === "TOKEN_REFRESHED") {
        void workspaceSupabaseService.verifySession().then((verified) => {
          if (!verified) {
            setSession(null);
            setData(emptyWorkspaceData());
          }
        });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [hydrate]);

  const fail = (err: unknown, fallback: string) => {
    toast.error(err instanceof Error ? err.message : fallback);
  };

  const saveProject = (p: Project) => {
    if (!session) return;
    const prev = data.projects.find((v) => v.id === p.id);
    const activityText = `${
      p.status === "Archived" && prev?.status !== "Archived"
        ? "Archived"
        : prev
          ? "Updated"
          : "Created"
    } ${p.name}`;

    void workspaceSupabaseService
      .saveProject(session.userId, p, activityText)
      .then((activity) => {
        setData((d) => ({
          ...d,
          projects: d.projects.some((v) => v.id === p.id)
            ? d.projects.map((v) => (v.id === p.id ? p : v))
            : [p, ...d.projects],
          activities: [activity, ...d.activities].slice(0, 200),
        }));
        toast.success("Project saved");
      })
      .catch((err) => fail(err, "Could not save project."));
  };

  const deleteProject = (id: string) => {
    if (!session) return;
    void workspaceSupabaseService
      .deleteProject(session.userId, id, data.vault)
      .then(() => {
        setData((d) => ({
          ...d,
          projects: d.projects.filter((p) => p.id !== id),
          tasks: d.tasks.filter((t) => t.projectId !== id),
          reports: d.reports.filter((r) => r.projectId !== id),
          vault: d.vault.filter((v) => v.projectId !== id),
          activities: d.activities.filter((a) => a.projectId !== id),
        }));
        toast.success("Project deleted");
      })
      .catch((err) => fail(err, "Could not delete project."));
  };

  const saveTask = (t: Task) => {
    if (!session) return;
    const prev = data.tasks.find((v) => v.id === t.id);
    const activityText = `${
      prev && prev.due !== t.due
        ? "Changed task deadline for"
        : t.status === "Completed" && prev?.status !== "Completed"
          ? "Completed"
          : prev
            ? "Updated"
            : "Created"
    } ${t.title}`;

    void workspaceSupabaseService
      .saveTask(session.userId, t, activityText)
      .then((activity) => {
        setData((d) => ({
          ...d,
          tasks: d.tasks.some((v) => v.id === t.id)
            ? d.tasks.map((v) => (v.id === t.id ? t : v))
            : [t, ...d.tasks],
          activities: [activity, ...d.activities].slice(0, 200),
        }));
        toast.success("Task saved");
      })
      .catch((err) => fail(err, "Could not save task."));
  };

  const deleteTask = (id: string) => {
    if (!session) return;
    void workspaceSupabaseService
      .deleteTask(session.userId, id)
      .then(() => {
        setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) }));
        toast.success("Task deleted");
      })
      .catch((err) => fail(err, "Could not delete task."));
  };

  const completeTask = (id: string) => {
    if (!session) return;
    const target = data.tasks.find((v) => v.id === id);
    if (!target) return;
    const completed = target.status !== "Completed";
    const updated: Task = {
      ...target,
      status: completed ? "Completed" : "Pending",
      completed: completed ? dateOffset(0) : null,
    };
    const activityText = `${completed ? "Completed" : "Reopened"} ${target.title}`;

    void workspaceSupabaseService
      .saveTask(session.userId, updated, activityText)
      .then((activity) => {
        setData((d) => ({
          ...d,
          tasks: d.tasks.map((v) => (v.id === id ? updated : v)),
          activities: [activity, ...d.activities].slice(0, 200),
        }));
      })
      .catch((err) => fail(err, "Could not update task."));
  };

  const saveReport = (r: Report) => {
    if (!session) return;
    void workspaceSupabaseService
      .saveReport(session.userId, r)
      .then(() => {
        setData((d) => ({
          ...d,
          reports: d.reports.some((v) => v.id === r.id)
            ? d.reports.map((v) => (v.id === r.id ? r : v))
            : [r, ...d.reports],
        }));
        toast.success("Report schedule saved");
      })
      .catch((err) => fail(err, "Could not save report reminder."));
  };

  const deleteReport = (id: string) => {
    if (!session) return;
    void workspaceSupabaseService
      .deleteReport(session.userId, id)
      .then(() => {
        setData((d) => ({ ...d, reports: d.reports.filter((r) => r.id !== id) }));
        toast.success("Report reminder deleted");
      })
      .catch((err) => fail(err, "Could not delete report reminder."));
  };

  const completeReport = (id: string) => {
    if (!session) return;
    void workspaceSupabaseService
      .completeReport(id)
      .then(async () => {
        await hydrate();
        toast.success("Report marked complete");
      })
      .catch((err) => fail(err, "Could not complete report."));
  };

  const saveVault = async (v: VaultItem, credentialSecret?: string) => {
    if (!session) return;
    const activity = await workspaceSupabaseService.saveVaultItem(
      session.userId,
      v,
      credentialSecret,
    );
    setData((d) => ({
      ...d,
      vault: d.vault.some((i) => i.id === v.id)
        ? d.vault.map((i) => (i.id === v.id ? v : i))
        : [v, ...d.vault],
      activities: [activity, ...d.activities].slice(0, 200),
    }));
    toast.success("Vault item saved");
  };

  const uploadVaultFiles = async (projectId: string, files: FileList | null) => {
    if (!session || !files || !files.length) return;
    for (const file of Array.from(files)) {
      try {
        const { item, activity } = await workspaceSupabaseService.uploadVaultDocument(
          session.userId,
          projectId,
          file,
        );
        setData((d) => ({
          ...d,
          vault: [item, ...d.vault],
          activities: [activity, ...d.activities].slice(0, 200),
        }));
        toast.success(`Uploaded ${file.name}`);
      } catch (err) {
        fail(err, `Failed to upload ${file.name}`);
      }
    }
  };

  const deleteVault = (id: string) => {
    if (!session) return;
    const item = data.vault.find((v) => v.id === id);
    if (!item) return;
    void workspaceSupabaseService
      .deleteVaultItem(session.userId, item)
      .then(() => {
        setData((d) => ({ ...d, vault: d.vault.filter((v) => v.id !== id) }));
        toast.success("Vault item removed");
      })
      .catch((err) => fail(err, "Could not remove vault item."));
  };

  const updateProfile = (changes: Partial<Profile>) => {
    if (!session) return;
    const nextProfile = { ...data.profile, ...changes };
    setData((d) => ({ ...d, profile: nextProfile }));
    void workspaceSupabaseService
      .saveProfileAndSettings(session.userId, nextProfile)
      .then(() => {
        toast.success("Preferences saved");
      })
      .catch((err) => fail(err, "Could not save preferences."));
  };

  const markNotificationsRead = (keys: string[]) => {
    if (!session || !keys.length) return;
    const nextRead = [...new Set([...data.readNotifications, ...keys])];
    setData((d) => ({ ...d, readNotifications: nextRead }));
    void workspaceSupabaseService
      .saveNotificationStates(
        session.userId,
        keys.map((key) => ({
          key,
          isRead: true,
          isCleared: data.clearedNotifications.includes(key),
        })),
      )
      .catch((err) => fail(err, "Could not update notifications."));
  };

  const clearNotifications = (keys: string[]) => {
    if (!session || !keys.length) return;
    const nextCleared = [...new Set([...data.clearedNotifications, ...keys])];
    setData((d) => ({ ...d, clearedNotifications: nextCleared }));
    void workspaceSupabaseService
      .saveNotificationStates(
        session.userId,
        keys.map((key) => ({
          key,
          isRead: data.readNotifications.includes(key),
          isCleared: true,
        })),
      )
      .catch((err) => fail(err, "Could not clear notifications."));
  };

  return (
    <Context.Provider
      value={{
        data,
        templates,
        ready,
        loading,
        error,
        session,
        setData,
        refreshWorkspace: hydrate,
        signIn: async (login, password, remember) => {
          const verified = await workspaceSupabaseService.signIn(login, password, remember);
          setSession(verified.session);
          const loaded = await workspaceSupabaseService.loadWorkspace(
            verified.session.userId,
            verified.profile,
          );
          setData(loaded.data);
          if (loaded.templates.length) setTemplates(loaded.templates);
          setReady(true);
        },
        signOut: async () => {
          await workspaceSupabaseService.signOut();
          setSession(null);
          setData(emptyWorkspaceData());
        },
        saveProject,
        deleteProject,
        saveTask,
        deleteTask,
        completeTask,
        saveReport,
        deleteReport,
        completeReport,
        saveVault,
        uploadVaultFiles,
        deleteVault,
        updateProfile,
        markNotificationsRead,
        clearNotifications,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useWorkspace() {
  const store = useContext(Context);
  if (!store) throw new Error("WorkspaceProvider is required");
  return store;
}
