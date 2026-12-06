import { getCrmSupabase, setCrmRememberPreference } from "@/lib/supabase";
import {
  crmRevealVaultSecretFn,
  crmSaveVaultSecretFn,
  crmVerifyActiveAccountFn,
  requestPasswordResetFn,
  signInWithLoginOrEmailFn,
} from "@/lib/server-fns";
import {
  dateOffset,
  type Activity,
  type Priority,
  type Profile,
  type Project,
  type ProjectStatus,
  type Report,
  type Task,
  type TaskStatus,
  type TaskTemplateItem,
  type VaultItem,
  type WorkspaceData,
} from "./models";

export interface CrmSession {
  userId: string;
  email: string;
}

export function emptyWorkspaceData(): WorkspaceData {
  return {
    projects: [],
    tasks: [],
    reports: [],
    vault: [],
    activities: [],
    profile: {
      name: "",
      email: "",
      role: "SEO & Digital Marketing",
      theme: "system",
      deadlines: true,
      reports: true,
      defaultPriority: "Medium",
      defaultStatus: "Pending",
    },
    readNotifications: [],
    clearedNotifications: [],
  };
}

async function getCrmToken(): Promise<string> {
  const { data } = await getCrmSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    throw new Error("Your session has expired. Please sign in again.");
  }
  return token;
}

function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  return `${Math.max(0.1, bytes / 1024).toFixed(1)} KB`;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 120) || "document";
}

export const workspaceSupabaseService = {
  async verifySession(): Promise<{
    session: CrmSession;
    profile: Profile;
  } | null> {
    if (typeof window === "undefined") return null;
    try {
      const client = getCrmSupabase();
      const { data } = await client.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return null;

      const ctx = await crmVerifyActiveAccountFn({
        headers: { Authorization: `Bearer ${token}` },
      });

      return {
        session: {
          userId: ctx.profile.id,
          email: ctx.profile.email,
        },
        profile: {
          name: ctx.profile.name,
          email: ctx.profile.email,
          role: ctx.profile.roleTitle,
          theme: ctx.settings.theme,
          deadlines: ctx.settings.deadlines,
          reports: ctx.settings.reports,
          defaultPriority: ctx.settings.defaultPriority,
          defaultStatus: ctx.settings.defaultStatus,
        },
      };
    } catch {
      try {
        await getCrmSupabase().auth.signOut();
      } catch {
        /* ignore */
      }
      return null;
    }
  },

  async signIn(
    login: string,
    password: string,
    remember: boolean,
  ): Promise<{ session: CrmSession; profile: Profile }> {
    setCrmRememberPreference(remember);
    const result = await signInWithLoginOrEmailFn({
      data: { login, password, surface: "crm" },
    });

    const client = getCrmSupabase();
    const { error } = await client.auth.setSession({
      access_token: result.access_token,
      refresh_token: result.refresh_token,
    });
    if (error) {
      throw new Error(error.message);
    }

    const verified = await this.verifySession();
    if (!verified) {
      throw new Error("This account is not active. Please contact the platform owner.");
    }
    return verified;
  },

  async signOut(): Promise<void> {
    await getCrmSupabase().auth.signOut();
  },

  async requestPasswordReset(email: string): Promise<void> {
    await requestPasswordResetFn({ data: { email, surface: "crm" } });
  },

  async loadWorkspace(
    userId: string,
    baseProfile: Profile,
  ): Promise<{ data: WorkspaceData; templates: TaskTemplateItem[] }> {
    const client = getCrmSupabase();

    const [
      projectsRes,
      targetsRes,
      tasksRes,
      reportsRes,
      vaultRes,
      activitiesRes,
      notifRes,
      templatesRes,
    ] = await Promise.all([
      client
        .from("projects")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      client
        .from("project_targets")
        .select("*")
        .eq("user_id", userId)
        .order("sort_order", { ascending: true }),
      client.from("tasks").select("*").eq("user_id", userId).order("due_date", { ascending: true }),
      client
        .from("reports")
        .select("*")
        .eq("user_id", userId)
        .order("due_date", { ascending: true }),
      client
        .from("vault_items")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      client
        .from("activity_logs")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(200),
      client.from("notification_states").select("*").eq("user_id", userId),
      client.from("task_templates").select("*").order("sort_order", { ascending: true }),
    ]);

    const firstError =
      projectsRes.error ||
      targetsRes.error ||
      tasksRes.error ||
      reportsRes.error ||
      vaultRes.error ||
      activitiesRes.error ||
      notifRes.error ||
      templatesRes.error;

    if (firstError) {
      throw new Error(firstError.message);
    }

    const targetsByProject = new Map<string, { category: string; target: number }[]>();
    for (const row of targetsRes.data ?? []) {
      const list = targetsByProject.get(row.project_id as string) ?? [];
      list.push({ category: row.category as string, target: Number(row.target) });
      targetsByProject.set(row.project_id as string, list);
    }

    const projects: Project[] = (projectsRes.data ?? []).map((p) => ({
      id: p.id as string,
      name: p.name as string,
      client: p.client as string,
      website: (p.website as string) ?? "",
      description: (p.description as string) ?? "",
      created: typeof p.created_at === "string" ? p.created_at.slice(0, 10) : dateOffset(0),
      start: p.start_date as string,
      end: p.end_date as string,
      status: p.status as ProjectStatus,
      notes: (p.notes as string) ?? "",
      developer: (p.developer as string) ?? "",
      color: (p.color as string) ?? "blue",
      initials: (p.initials as string) ?? "",
      targets: targetsByProject.get(p.id as string) ?? [],
    }));

    const tasks: Task[] = (tasksRes.data ?? []).map((t) => ({
      id: t.id as string,
      projectId: t.project_id as string,
      title: t.title as string,
      description: (t.description as string) ?? "",
      due: t.due_date as string,
      priority: t.priority as Priority,
      status: t.status as TaskStatus,
      notes: (t.notes as string) ?? "",
      created: (t.created_date as string) ?? dateOffset(0),
      completed: (t.completed_date as string | null) ?? null,
      category: (t.category as string) ?? "",
    }));

    const reports: Report[] = (reportsRes.data ?? []).map((r) => ({
      id: r.id as string,
      projectId: r.project_id as string,
      due: r.due_date as string,
      status: r.status as "Pending" | "Completed",
      recurring: Boolean(r.recurring),
      notes: (r.notes as string) ?? "",
      url: (r.url as string) ?? "",
    }));

    const vault: VaultItem[] = (vaultRes.data ?? []).map((v) => ({
      id: v.id as string,
      projectId: v.project_id as string,
      type: v.type as VaultItem["type"],
      name: v.name as string,
      url: (v.url as string) ?? "",
      username: (v.username as string) ?? "",
      notes: (v.notes as string) ?? "",
      size: (v.file_size_label as string) || formatBytes(v.file_size_bytes as number | null),
      ...(v.uploaded_date ? { uploaded: v.uploaded_date as string } : {}),
      ...(v.file_category ? { fileCategory: v.file_category as string } : {}),
      ...(v.file_path ? { filePath: v.file_path as string } : {}),
      ...(v.file_mime_type ? { fileMimeType: v.file_mime_type as string } : {}),
    }));

    const activities: Activity[] = (activitiesRes.data ?? []).map((a) => ({
      id: a.id as string,
      text: a.text as string,
      projectId: (a.project_id as string | null) ?? "",
      date: a.created_at as string,
      kind: a.kind as Activity["kind"],
    }));

    const readNotifications: string[] = [];
    const clearedNotifications: string[] = [];
    for (const n of notifRes.data ?? []) {
      if (n.is_read) readNotifications.push(n.notification_key as string);
      if (n.is_cleared) clearedNotifications.push(n.notification_key as string);
    }

    const templates: TaskTemplateItem[] = (templatesRes.data ?? []).map((tpl) => ({
      id: tpl.id as string,
      title: tpl.title as string,
      category: (tpl.category as string) ?? "SEO",
      description: (tpl.description as string) ?? "",
      priority: (tpl.priority as Priority) ?? "Medium",
      days: Number(tpl.default_days ?? 7),
    }));

    return {
      data: {
        projects,
        tasks,
        reports,
        vault,
        activities,
        profile: baseProfile,
        readNotifications,
        clearedNotifications,
      },
      templates,
    };
  },

  async logActivity(
    userId: string,
    text: string,
    kind: Activity["kind"],
    projectId?: string,
  ): Promise<Activity> {
    const { data, error } = await getCrmSupabase()
      .from("activity_logs")
      .insert({
        user_id: userId,
        project_id: projectId || null,
        text,
        kind,
      })
      .select("*")
      .single();

    if (error || !data) {
      return {
        id: crypto.randomUUID(),
        text,
        projectId: projectId ?? "",
        date: new Date().toISOString(),
        kind,
      };
    }

    return {
      id: data.id as string,
      text: data.text as string,
      projectId: (data.project_id as string | null) ?? "",
      date: data.created_at as string,
      kind: data.kind as Activity["kind"],
    };
  },

  async saveProject(userId: string, p: Project, activityText: string): Promise<Activity> {
    const client = getCrmSupabase();
    const { error: projErr } = await client.from("projects").upsert(
      {
        id: p.id,
        user_id: userId,
        name: p.name,
        client: p.client,
        website: p.website,
        description: p.description,
        start_date: p.start,
        end_date: p.end,
        status: p.status,
        notes: p.notes,
        developer: p.developer,
        color: p.color,
        initials: p.initials,
      },
      { onConflict: "id" },
    );
    if (projErr) throw new Error(projErr.message);

    const { error: delTargetsErr } = await client
      .from("project_targets")
      .delete()
      .eq("project_id", p.id)
      .eq("user_id", userId);
    if (delTargetsErr) throw new Error(delTargetsErr.message);

    if (p.targets.length > 0) {
      const { error: insTargetsErr } = await client.from("project_targets").insert(
        p.targets.map((t, index) => ({
          project_id: p.id,
          user_id: userId,
          category: t.category,
          target: t.target,
          sort_order: index,
        })),
      );
      if (insTargetsErr) throw new Error(insTargetsErr.message);
    }

    return await this.logActivity(userId, activityText, "project", p.id);
  },

  async deleteProject(userId: string, projectId: string, vaultItems: VaultItem[]): Promise<void> {
    const client = getCrmSupabase();
    const paths = vaultItems
      .filter((v) => v.projectId === projectId && v.filePath)
      .map((v) => v.filePath as string);

    if (paths.length > 0) {
      const { error: storageErr } = await client.storage.from("vault-documents").remove(paths);
      if (storageErr) {
        throw new Error(`Could not delete project files from storage: ${storageErr.message}`);
      }
    }

    const { error } = await client
      .from("projects")
      .delete()
      .eq("id", projectId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  },

  async saveTask(userId: string, t: Task, activityText: string): Promise<Activity> {
    const client = getCrmSupabase();
    const { error } = await client.from("tasks").upsert(
      {
        id: t.id,
        project_id: t.projectId,
        user_id: userId,
        title: t.title,
        description: t.description,
        due_date: t.due,
        priority: t.priority,
        status: t.status,
        notes: t.notes,
        category: t.category,
        created_date: t.created,
        completed_date: t.completed,
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);
    return await this.logActivity(userId, activityText, "task", t.projectId);
  },

  async deleteTask(userId: string, taskId: string): Promise<void> {
    const { error } = await getCrmSupabase()
      .from("tasks")
      .delete()
      .eq("id", taskId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  },

  async saveReport(userId: string, r: Report): Promise<void> {
    const { error } = await getCrmSupabase().from("reports").upsert(
      {
        id: r.id,
        project_id: r.projectId,
        user_id: userId,
        due_date: r.due,
        status: r.status,
        recurring: r.recurring,
        notes: r.notes,
        url: r.url,
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);
  },

  async deleteReport(userId: string, reportId: string): Promise<void> {
    const { error } = await getCrmSupabase()
      .from("reports")
      .delete()
      .eq("id", reportId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  },

  async completeReport(reportId: string): Promise<void> {
    const { error } = await getCrmSupabase().rpc("complete_report_and_schedule_next", {
      p_report_id: reportId,
    });
    if (error) throw new Error(error.message);
  },

  async saveVaultItem(userId: string, v: VaultItem, credentialSecret?: string): Promise<Activity> {
    const client = getCrmSupabase();
    const { error } = await client.from("vault_items").upsert(
      {
        id: v.id,
        project_id: v.projectId,
        user_id: userId,
        type: v.type,
        name: v.name,
        url: v.url,
        username: v.username,
        notes: v.notes,
        file_path: v.filePath ?? null,
        file_size_label: v.size,
        file_mime_type: v.fileMimeType ?? null,
        file_category: v.fileCategory ?? null,
        uploaded_date: v.uploaded ?? null,
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);

    if (v.type === "credential" && credentialSecret) {
      const token = await getCrmToken();
      await crmSaveVaultSecretFn({
        data: { vaultItemId: v.id, secret: credentialSecret },
        headers: { Authorization: `Bearer ${token}` },
      });
    }

    return await this.logActivity(
      userId,
      `${v.type === "document" ? "Uploaded file" : "Updated vault record"}: ${v.name}`,
      v.type === "document" ? "file" : "project",
      v.projectId,
    );
  },

  async uploadVaultDocument(
    userId: string,
    projectId: string,
    file: File,
  ): Promise<{ item: VaultItem; activity: Activity }> {
    const client = getCrmSupabase();
    const itemId = crypto.randomUUID();
    const storagePath = `${userId}/${projectId}/${itemId}-${sanitizeFilename(file.name)}`;

    const { error: uploadErr } = await client.storage
      .from("vault-documents")
      .upload(storagePath, file, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadErr) {
      throw new Error(`Upload failed for ${file.name}: ${uploadErr.message}`);
    }

    const uploadedDate = dateOffset(0);
    const sizeLabel = formatBytes(file.size);

    const { error: dbErr } = await client.from("vault_items").insert({
      id: itemId,
      project_id: projectId,
      user_id: userId,
      type: "document",
      name: file.name,
      url: "",
      username: "",
      notes: "",
      file_path: storagePath,
      file_size_bytes: file.size,
      file_size_label: sizeLabel,
      file_mime_type: file.type || null,
      file_category: "Project documents",
      uploaded_date: uploadedDate,
    });

    if (dbErr) {
      await client.storage.from("vault-documents").remove([storagePath]);
      throw new Error(`Could not save metadata for ${file.name}: ${dbErr.message}`);
    }

    const item: VaultItem = {
      id: itemId,
      projectId,
      type: "document",
      name: file.name,
      url: "",
      username: "",
      notes: "",
      size: sizeLabel,
      uploaded: uploadedDate,
      fileCategory: "Project documents",
      filePath: storagePath,
      ...(file.type ? { fileMimeType: file.type } : {}),
    };

    const activity = await this.logActivity(
      userId,
      `Uploaded file: ${file.name}`,
      "file",
      projectId,
    );

    return { item, activity };
  },

  async getSignedDocumentUrl(filePath: string): Promise<string> {
    const { data, error } = await getCrmSupabase()
      .storage.from("vault-documents")
      .createSignedUrl(filePath, 60);
    if (error || !data?.signedUrl) {
      throw new Error(error?.message || "Could not generate download link.");
    }
    return data.signedUrl;
  },

  async revealVaultSecret(vaultItemId: string): Promise<string> {
    const token = await getCrmToken();
    const res = await crmRevealVaultSecretFn({
      data: { vaultItemId },
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.secret;
  },

  async deleteVaultItem(userId: string, item: VaultItem): Promise<void> {
    const client = getCrmSupabase();
    if (item.filePath) {
      const { error: storageErr } = await client.storage
        .from("vault-documents")
        .remove([item.filePath]);
      if (storageErr) {
        throw new Error(`Could not remove file from storage: ${storageErr.message}`);
      }
    }

    const { error } = await client
      .from("vault_items")
      .delete()
      .eq("id", item.id)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
  },

  async saveProfileAndSettings(userId: string, profile: Profile): Promise<void> {
    const client = getCrmSupabase();
    const [profRes, setRes] = await Promise.all([
      client
        .from("profiles")
        .update({
          name: profile.name,
          role_title: profile.role,
        })
        .eq("id", userId),
      client.from("user_settings").upsert(
        {
          user_id: userId,
          theme: profile.theme,
          deadlines_enabled: profile.deadlines,
          reports_enabled: profile.reports,
          default_priority: profile.defaultPriority,
          default_status: profile.defaultStatus,
        },
        { onConflict: "user_id" },
      ),
    ]);

    if (profRes.error) throw new Error(profRes.error.message);
    if (setRes.error) throw new Error(setRes.error.message);
  },

  async saveNotificationStates(
    userId: string,
    updates: { key: string; isRead: boolean; isCleared: boolean }[],
  ): Promise<void> {
    if (!updates.length) return;
    const { error } = await getCrmSupabase()
      .from("notification_states")
      .upsert(
        updates.map((u) => ({
          user_id: userId,
          notification_key: u.key,
          is_read: u.isRead,
          is_cleared: u.isCleared,
        })),
        { onConflict: "user_id,notification_key" },
      );
    if (error) throw new Error(error.message);
  },
};
