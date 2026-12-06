import { createServerFn } from "@tanstack/react-start";
import type { ThemePreference } from "@/lib/theme";
import type {
  AccountStatus,
  OwnerData,
  PlatformActivity,
  PlatformUser,
} from "@/features/owner/models";

async function readBearerToken(): Promise<string> {
  const [{ getRequestHeader }, { extractBearerToken }] = await Promise.all([
    import("@tanstack/react-start/server"),
    import("../server/supabase-admin"),
  ]);
  return extractBearerToken(getRequestHeader("authorization"));
}

async function resolveAppOrigin(envAppOrigin: string): Promise<string> {
  if (envAppOrigin) return envAppOrigin;
  try {
    const { getRequestUrl } = await import("@tanstack/react-start/server");
    const url = getRequestUrl({ xForwardedHost: true });
    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.origin;
    }
  } catch {
    /* ignore */
  }
  return "http://localhost:8081";
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export const signInWithLoginOrEmailFn = createServerFn({ method: "POST" })
  .validator((input: { login: string; password: string; surface: "crm" | "owner" }) => input)
  .handler(async ({ data }) => {
    const { createAdminClient, createAnonServerClient, logPlatformActivity } =
      await import("../server/supabase-admin");

    const login = data.login.trim().toLowerCase();
    const password = data.password;
    if (!login || !password) {
      throw new Error(
        data.surface === "owner"
          ? "The owner login ID or password is incorrect. Regular accounts cannot enter the owner panel."
          : "Your login ID or password is incorrect.",
      );
    }

    const { admin } = await createAdminClient();
    const { client: anonClient } = await createAnonServerClient();

    const { data: profile } = await admin
      .from("profiles")
      .select("id, auth_user_id, name, email, login_id, status, deleted_at")
      .or(`email.eq.${login},login_id.eq.${login}`)
      .is("deleted_at", null)
      .maybeSingle();

    const resolvedEmail = profile?.email ?? (isValidEmail(login) ? login : null);
    if (!resolvedEmail) {
      throw new Error(
        data.surface === "owner"
          ? "The owner login ID or password is incorrect. Regular accounts cannot enter the owner panel."
          : "Your login ID or password is incorrect.",
      );
    }

    const { data: authData, error: authError } = await anonClient.auth.signInWithPassword({
      email: resolvedEmail,
      password,
    });

    if (authError || !authData.session || !authData.user) {
      throw new Error(
        data.surface === "owner"
          ? "The owner login ID or password is incorrect. Regular accounts cannot enter the owner panel."
          : "Your login ID or password is incorrect.",
      );
    }

    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", authData.user.id)
      .maybeSingle();

    const { data: userProfile } = await admin
      .from("profiles")
      .select("id, name, email, status, deleted_at")
      .eq("auth_user_id", authData.user.id)
      .is("deleted_at", null)
      .maybeSingle();

    if (data.surface === "owner") {
      if (roleRow?.role !== "owner" || !userProfile || userProfile.status !== "Active") {
        throw new Error(
          "The owner login ID or password is incorrect. Regular accounts cannot enter the owner panel.",
        );
      }
      await admin
        .from("profiles")
        .update({ last_login_at: new Date().toISOString() })
        .eq("id", userProfile.id);

      await logPlatformActivity(admin, {
        actorUserId: userProfile.id,
        targetUserId: userProfile.id,
        text: "Platform owner signed in",
        kind: "Login",
      });
    } else {
      if (roleRow?.role !== "user" || !userProfile) {
        throw new Error("Your login ID or password is incorrect.");
      }
      if (userProfile.status !== "Active") {
        throw new Error("This account is not active. Please contact the platform owner.");
      }
      await admin
        .from("profiles")
        .update({ last_login_at: new Date().toISOString() })
        .eq("id", userProfile.id);

      await logPlatformActivity(admin, {
        actorUserId: userProfile.id,
        targetUserId: userProfile.id,
        text: `${userProfile.name} signed in to their CRM`,
        kind: "Login",
      });
    }

    return {
      access_token: authData.session.access_token,
      refresh_token: authData.session.refresh_token,
      userId: authData.user.id,
      email: userProfile.email,
    };
  });

export const submitRegistrationRequestFn = createServerFn({ method: "POST" })
  .validator((input: { name: string; email: string; notes: string }) => input)
  .handler(async ({ data }) => {
    const [{ getRequestIP }, { createAdminClient, logPlatformActivity, sha256Hex }] =
      await Promise.all([
        import("@tanstack/react-start/server"),
        import("../server/supabase-admin"),
      ]);

    const name = data.name.trim();
    const email = data.email.trim().toLowerCase();
    const notes = data.notes.trim().slice(0, 1000);

    if (!name || name.length > 100 || !isValidEmail(email)) {
      throw new Error("Enter a valid full name and email address.");
    }

    const { admin } = await createAdminClient();
    const ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
    const ipKey = await sha256Hex(`reg:ip:${ip}`);
    const emailKey = await sha256Hex(`reg:email:${email}`);

    const [ipAllowed, emailAllowed] = await Promise.all([
      admin.rpc("check_registration_rate_limit", {
        p_key_hash: ipKey,
        p_max_attempts: 5,
        p_window_seconds: 3600,
      }),
      admin.rpc("check_registration_rate_limit", {
        p_key_hash: emailKey,
        p_max_attempts: 3,
        p_window_seconds: 3600,
      }),
    ]);

    if (ipAllowed.data === false || emailAllowed.data === false) {
      throw new Error("Too many registration requests. Please try again later.");
    }

    const [{ data: existingProfile }, { data: existingRequest }] = await Promise.all([
      admin.from("profiles").select("id").eq("email", email).is("deleted_at", null).maybeSingle(),
      admin
        .from("registration_requests")
        .select("id")
        .eq("email", email)
        .eq("status", "Pending")
        .maybeSingle(),
    ]);

    if (existingProfile || existingRequest) {
      throw new Error("An account or pending request already exists for this email.");
    }

    const { error } = await admin.from("registration_requests").insert({
      name,
      email,
      notes,
      status: "Pending",
    });

    if (error) {
      throw new Error("Unable to submit registration request. Please try again.");
    }

    await logPlatformActivity(admin, {
      text: `New registration request from ${name}`,
      kind: "Registration",
    });

    return { ok: true };
  });

export const requestPasswordResetFn = createServerFn({ method: "POST" })
  .validator((input: { email: string; surface: "crm" | "owner" }) => input)
  .handler(async ({ data }) => {
    const [
      { getRequestIP },
      { createAdminClient, createAnonServerClient, logPlatformActivity, sha256Hex },
    ] = await Promise.all([
      import("@tanstack/react-start/server"),
      import("../server/supabase-admin"),
    ]);

    const email = data.email.trim().toLowerCase();
    if (!isValidEmail(email)) {
      throw new Error("Enter a valid email address.");
    }

    const { admin, env } = await createAdminClient();
    const ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
    const limitKey = await sha256Hex(`pwreset:${data.surface}:${ip}:${email}`);
    const allowed = await admin.rpc("check_registration_rate_limit", {
      p_key_hash: limitKey,
      p_max_attempts: 5,
      p_window_seconds: 3600,
    });
    if (allowed.data === false) {
      throw new Error("Too many reset requests. Please try again later.");
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("id, auth_user_id, name, email, status")
      .eq("email", email)
      .is("deleted_at", null)
      .maybeSingle();

    if (profile?.auth_user_id) {
      const { data: roleRow } = await admin
        .from("user_roles")
        .select("role")
        .eq("user_id", profile.auth_user_id)
        .maybeSingle();

      const expectedRole = data.surface === "owner" ? "owner" : "user";
      if (roleRow?.role === expectedRole) {
        const redirectOrigin = await resolveAppOrigin(env.appOrigin);
        const { client: anonClient } = await createAnonServerClient();
        const { error: resetError } = await anonClient.auth.resetPasswordForEmail(email, {
          redirectTo: `${redirectOrigin}/reset-password`,
        });
        if (resetError) {
          throw new Error(resetError.message);
        }

        if (expectedRole === "user") {
          await admin.from("profiles").update({ reset_status: "Pending" }).eq("id", profile.id);
        }

        await logPlatformActivity(admin, {
          targetUserId: profile.id,
          text: `Password reset email requested for ${profile.name}`,
          kind: "Password reset",
        });
      }
    }

    return { ok: true };
  });

export const completePasswordSetupFn = createServerFn({ method: "POST" })
  .validator((input: { password: string }) => input)
  .handler(async ({ data }) => {
    const { requireVerifiedUser, logPlatformActivity } = await import("../server/supabase-admin");

    const password = data.password;
    if (password.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }

    const token = await readBearerToken();
    const { user, admin } = await requireVerifiedUser(token);

    const { data: profile, error: profileErr } = await admin
      .from("profiles")
      .select("id, name, status, deleted_at")
      .eq("auth_user_id", user.id)
      .is("deleted_at", null)
      .maybeSingle();

    if (profileErr || !profile) {
      throw new Error("Account no longer exists.");
    }

    const { error: updateErr } = await admin.auth.admin.updateUserById(user.id, { password });
    if (updateErr) {
      throw new Error(updateErr.message);
    }

    const nextStatus = profile.status === "Invited" ? "Active" : profile.status;
    await admin
      .from("profiles")
      .update({
        reset_status: "Completed",
        status: nextStatus,
      })
      .eq("id", profile.id);

    await admin.from("user_settings").upsert({ user_id: profile.id }, { onConflict: "user_id" });

    await logPlatformActivity(admin, {
      actorUserId: profile.id,
      targetUserId: profile.id,
      text: `${profile.name} completed password setup/reset`,
      kind: "Password reset",
    });

    return { ok: true, status: nextStatus };
  });

export const ownerVerifySessionFn = createServerFn({ method: "GET" }).handler(async () => {
  const { requireOwner } = await import("../server/supabase-admin");
  const token = await readBearerToken();
  const { profile } = await requireOwner(token);
  return {
    ownerId: profile.id,
    name: profile.name,
    email: profile.email,
  };
});

export const ownerLoadDashboardFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<OwnerData> => {
    const { requireOwner } = await import("../server/supabase-admin");
    const token = await readBearerToken();
    const { admin } = await requireOwner(token);

    const [
      { data: roleRows, error: rolesErr },
      { data: profileRows, error: profilesErr },
      { data: requestRows, error: requestsErr },
      { data: activityRows, error: activitiesErr },
      { data: metricsRow, error: metricsErr },
      { data: settingsRow, error: settingsErr },
      authUsersRes,
    ] = await Promise.all([
      admin.from("user_roles").select("user_id, role"),
      admin
        .from("profiles")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
      admin.from("registration_requests").select("*").order("created_at", { ascending: false }),
      admin
        .from("platform_activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      admin.from("platform_metrics").select("*").eq("id", 1).single(),
      admin.from("owner_settings").select("*").eq("id", 1).single(),
      admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);

    if (rolesErr || profilesErr || requestsErr || activitiesErr || metricsErr || settingsErr) {
      throw new Error("Failed to load owner platform data.");
    }

    const roleByUserId = new Map((roleRows ?? []).map((r) => [r.user_id, r.role]));
    const lastSignInById = new Map(
      (authUsersRes.data?.users ?? []).map((u) => [u.id, u.last_sign_in_at ?? null]),
    );

    const users: PlatformUser[] = (profileRows ?? [])
      .filter((p) => p.auth_user_id && roleByUserId.get(p.auth_user_id) === "user")
      .map((p) => ({
        id: p.id,
        name: p.name,
        email: p.email,
        loginId: p.login_id,
        status: p.status as AccountStatus,
        registered: p.created_at,
        lastLogin:
          p.last_login_at ?? (p.auth_user_id ? (lastSignInById.get(p.auth_user_id) ?? null) : null),
        passwordHash: "",
        salt: "",
        resetStatus: p.reset_status,
      }));

    const requests = (requestRows ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      date: r.created_at,
      status: r.status as "Pending" | "Approved" | "Rejected",
      notes: r.notes,
    }));

    const activities: PlatformActivity[] = (activityRows ?? []).map((a) => ({
      id: a.id,
      text: a.text,
      date: a.created_at,
      kind: a.kind as PlatformActivity["kind"],
    }));

    return {
      users,
      requests,
      activities,
      tickets: [],
      accountsCreated: metricsRow?.lifetime_accounts_created ?? users.length,
      profile: {
        name: settingsRow?.owner_name ?? "Platform Owner",
        contactEmail: settingsRow?.contact_email ?? "",
        theme: (settingsRow?.theme ?? "system") as ThemePreference,
      },
      settings: {
        requestNotifications: settingsRow?.request_notifications ?? true,
        accountNotifications: settingsRow?.account_notifications ?? true,
      },
    };
  },
);

export const ownerCreateOrApproveUserFn = createServerFn({ method: "POST" })
  .validator(
    (input: {
      name: string;
      email: string;
      loginId: string;
      status: AccountStatus;
      password: string;
      invitation: boolean;
      requestId?: string;
    }) => input,
  )
  .handler(async ({ data }) => {
    const { requireOwner, logPlatformActivity } = await import("../server/supabase-admin");
    const token = await readBearerToken();
    const { user: ownerUser, admin, env } = await requireOwner(token);

    const name = data.name.trim();
    const email = data.email.trim().toLowerCase();
    const loginId = (data.loginId.trim().toLowerCase() || email).replace(/\s+/g, "");

    if (!name || !isValidEmail(email)) {
      throw new Error("Enter a full name and valid email.");
    }

    if (data.requestId) {
      const { data: reqRow } = await admin
        .from("registration_requests")
        .select("id, status, email")
        .eq("id", data.requestId)
        .maybeSingle();
      if (!reqRow || reqRow.status !== "Pending") {
        throw new Error("Only pending requests can be approved.");
      }
      if (reqRow.email.toLowerCase() !== email) {
        throw new Error("Approved email must match the registration request.");
      }
    }

    const { data: existingProfile } = await admin
      .from("profiles")
      .select("id")
      .or(`email.eq.${email},login_id.eq.${loginId}`)
      .is("deleted_at", null)
      .maybeSingle();

    if (existingProfile) {
      throw new Error("This email or login ID is already in use.");
    }

    if (!data.invitation && data.password.length < 8) {
      throw new Error("Use at least 8 characters for the initial password.");
    }

    let createdAuthUserId: string;
    let initialStatus: AccountStatus;
    let resetStatus: "None" | "Pending" | "Completed" = "None";

    if (data.invitation || data.requestId) {
      const redirectOrigin = await resolveAppOrigin(env.appOrigin);
      const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(
        email,
        {
          redirectTo: `${redirectOrigin}/reset-password`,
          data: { name },
        },
      );
      if (inviteError || !inviteData.user) {
        throw new Error(inviteError?.message || "Failed to send user invitation email.");
      }
      createdAuthUserId = inviteData.user.id;
      initialStatus = "Invited";
      resetStatus = "Pending";
    } else {
      const { data: createData, error: createError } = await admin.auth.admin.createUser({
        email,
        password: data.password,
        email_confirm: true,
        user_metadata: { name },
      });
      if (createError || !createData.user) {
        throw new Error(createError?.message || "Failed to create Auth account.");
      }
      createdAuthUserId = createData.user.id;
      initialStatus = data.status === "Invited" ? "Active" : data.status;

      if (initialStatus !== "Active") {
        await admin.auth.admin.updateUserById(createdAuthUserId, { ban_duration: "876000h" });
      }
    }

    const { error: profileInsertErr } = await admin.from("profiles").insert({
      id: createdAuthUserId,
      auth_user_id: createdAuthUserId,
      name,
      email,
      login_id: loginId,
      status: initialStatus,
      reset_status: resetStatus,
    });

    if (profileInsertErr) {
      await admin.auth.admin.deleteUser(createdAuthUserId);
      throw new Error("Could not create user profile.");
    }

    await admin.from("user_roles").insert({
      user_id: createdAuthUserId,
      role: "user",
    });

    await admin.from("user_settings").insert({
      user_id: createdAuthUserId,
    });

    const { data: metricsRow } = await admin
      .from("platform_metrics")
      .select("lifetime_accounts_created")
      .eq("id", 1)
      .single();

    await admin
      .from("platform_metrics")
      .update({
        lifetime_accounts_created: (metricsRow?.lifetime_accounts_created ?? 0) + 1,
      })
      .eq("id", 1);

    if (data.requestId) {
      await admin
        .from("registration_requests")
        .update({
          status: "Approved",
          reviewed_by: ownerUser.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", data.requestId);
    }

    await logPlatformActivity(admin, {
      actorUserId: ownerUser.id,
      targetUserId: createdAuthUserId,
      text: data.requestId
        ? `Approved registration and sent invitation to ${name}`
        : data.invitation
          ? `Created and invited ${name}`
          : `Created account for ${name}`,
      kind: data.requestId ? "Approval" : "Registration",
    });

    return {
      userId: createdAuthUserId,
      invited: Boolean(data.invitation || data.requestId),
    };
  });

export const ownerUpdateUserFn = createServerFn({ method: "POST" })
  .validator((input: { userId: string; name: string; email: string; loginId: string }) => input)
  .handler(async ({ data }) => {
    const { requireOwner, logPlatformActivity } = await import("../server/supabase-admin");
    const token = await readBearerToken();
    const { user: ownerUser, admin } = await requireOwner(token);

    const name = data.name.trim();
    const email = data.email.trim().toLowerCase();
    const loginId = data.loginId.trim().toLowerCase() || email;

    if (!name || !isValidEmail(email)) {
      throw new Error("Enter a full name and valid email.");
    }

    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", data.userId)
      .maybeSingle();

    if (roleRow?.role !== "user") {
      throw new Error("Only regular user accounts can be edited here.");
    }

    const { data: conflict } = await admin
      .from("profiles")
      .select("id")
      .neq("id", data.userId)
      .or(`email.eq.${email},login_id.eq.${loginId}`)
      .is("deleted_at", null)
      .maybeSingle();

    if (conflict) {
      throw new Error("This email or login ID is already in use.");
    }

    const { data: current } = await admin
      .from("profiles")
      .select("email")
      .eq("id", data.userId)
      .single();

    if (current && current.email !== email) {
      const { error: authUpdateErr } = await admin.auth.admin.updateUserById(data.userId, {
        email,
        email_confirm: true,
      });
      if (authUpdateErr) {
        throw new Error(authUpdateErr.message);
      }
    }

    const { error: profileErr } = await admin
      .from("profiles")
      .update({ name, email, login_id: loginId })
      .eq("id", data.userId);

    if (profileErr) {
      throw new Error("Failed to update user details.");
    }

    await logPlatformActivity(admin, {
      actorUserId: ownerUser.id,
      targetUserId: data.userId,
      text: `Updated user details for ${name}`,
      kind: "Account",
    });

    return { ok: true };
  });

export const ownerSetUserStatusFn = createServerFn({ method: "POST" })
  .validator((input: { userId: string; status: AccountStatus }) => input)
  .handler(async ({ data }) => {
    const { requireOwner, logPlatformActivity } = await import("../server/supabase-admin");
    const token = await readBearerToken();
    const { user: ownerUser, admin } = await requireOwner(token);

    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", data.userId)
      .maybeSingle();

    if (roleRow?.role !== "user") {
      throw new Error("Cannot modify status for this account.");
    }

    const { data: targetProfile } = await admin
      .from("profiles")
      .select("id, name, status")
      .eq("id", data.userId)
      .is("deleted_at", null)
      .maybeSingle();

    if (!targetProfile) {
      throw new Error("Account not found.");
    }

    if (data.status === "Active" && targetProfile.status === "Invited") {
      throw new Error("This user must complete their password setup invitation first.");
    }

    const banDuration = data.status === "Active" ? "none" : "876000h";
    const { error: authErr } = await admin.auth.admin.updateUserById(data.userId, {
      ban_duration: banDuration,
    });
    if (authErr) {
      throw new Error(authErr.message);
    }

    const { error: profileErr } = await admin
      .from("profiles")
      .update({ status: data.status })
      .eq("id", data.userId);
    if (profileErr) {
      throw new Error("Failed to update account status.");
    }

    await logPlatformActivity(admin, {
      actorUserId: ownerUser.id,
      targetUserId: data.userId,
      text: `${targetProfile.name} account ${data.status.toLowerCase()}`,
      kind: "Account",
    });

    return { ok: true };
  });

export const ownerSendPasswordResetFn = createServerFn({ method: "POST" })
  .validator((input: { userId: string }) => input)
  .handler(async ({ data }) => {
    const { requireOwner, createAnonServerClient, logPlatformActivity } =
      await import("../server/supabase-admin");
    const token = await readBearerToken();
    const { user: ownerUser, admin, env } = await requireOwner(token);

    const { data: profile } = await admin
      .from("profiles")
      .select("id, name, email, auth_user_id")
      .eq("id", data.userId)
      .is("deleted_at", null)
      .maybeSingle();

    if (!profile || !profile.auth_user_id) {
      throw new Error("Account not found.");
    }

    const redirectOrigin = await resolveAppOrigin(env.appOrigin);
    const { client: anonClient } = await createAnonServerClient();
    const { error: resetErr } = await anonClient.auth.resetPasswordForEmail(profile.email, {
      redirectTo: `${redirectOrigin}/reset-password`,
    });
    if (resetErr) {
      throw new Error(resetErr.message);
    }

    await admin.from("profiles").update({ reset_status: "Pending" }).eq("id", profile.id);

    await logPlatformActivity(admin, {
      actorUserId: ownerUser.id,
      targetUserId: profile.id,
      text: `Password reset email sent to ${profile.name}`,
      kind: "Password reset",
    });

    return { ok: true };
  });

export const ownerDeleteUserFn = createServerFn({ method: "POST" })
  .validator((input: { userId: string }) => input)
  .handler(async ({ data }) => {
    const { requireOwner, logPlatformActivity } = await import("../server/supabase-admin");
    const token = await readBearerToken();
    const { user: ownerUser, admin } = await requireOwner(token);

    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", data.userId)
      .maybeSingle();

    if (roleRow?.role === "owner") {
      throw new Error("The owner account cannot be deleted.");
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("id, name, auth_user_id")
      .eq("id", data.userId)
      .is("deleted_at", null)
      .maybeSingle();

    if (!profile) {
      throw new Error("Account not found.");
    }

    // Preserve workspace & audit history while permanently revoking Auth access
    await admin
      .from("profiles")
      .update({
        status: "Deleted",
        deleted_at: new Date().toISOString(),
        auth_user_id: null,
      })
      .eq("id", profile.id);

    await logPlatformActivity(admin, {
      actorUserId: ownerUser.id,
      targetUserId: profile.id,
      text: `Deleted account for ${profile.name}`,
      kind: "Account",
    });

    if (profile.auth_user_id) {
      const { error: deleteErr } = await admin.auth.admin.deleteUser(profile.auth_user_id);
      if (deleteErr) {
        throw new Error(deleteErr.message);
      }
    }

    return { ok: true };
  });

export const ownerRejectRequestFn = createServerFn({ method: "POST" })
  .validator((input: { requestId: string }) => input)
  .handler(async ({ data }) => {
    const { requireOwner, logPlatformActivity } = await import("../server/supabase-admin");
    const token = await readBearerToken();
    const { user: ownerUser, admin } = await requireOwner(token);

    const { data: reqRow } = await admin
      .from("registration_requests")
      .select("id, name, status")
      .eq("id", data.requestId)
      .maybeSingle();

    if (!reqRow || reqRow.status !== "Pending") {
      throw new Error("Only pending requests can be rejected.");
    }

    const { error } = await admin
      .from("registration_requests")
      .update({
        status: "Rejected",
        reviewed_by: ownerUser.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", reqRow.id);

    if (error) {
      throw new Error("Failed to reject registration request.");
    }

    await logPlatformActivity(admin, {
      actorUserId: ownerUser.id,
      text: `Rejected registration for ${reqRow.name}`,
      kind: "Approval",
    });

    return { ok: true };
  });

export const ownerUpdateSettingsFn = createServerFn({ method: "POST" })
  .validator(
    (input: {
      owner_name?: string;
      contact_email?: string;
      theme?: ThemePreference;
      request_notifications?: boolean;
      account_notifications?: boolean;
    }) => input,
  )
  .handler(async ({ data }) => {
    const { requireOwner, logPlatformActivity } = await import("../server/supabase-admin");
    const token = await readBearerToken();
    const { user: ownerUser, admin } = await requireOwner(token);

    const patch: Record<string, unknown> = {};
    if (data.owner_name !== undefined) {
      const cleanName = data.owner_name.trim();
      if (!cleanName) throw new Error("Owner name is required.");
      patch["owner_name"] = cleanName;
      await admin.from("profiles").update({ name: cleanName }).eq("id", ownerUser.id);
    }
    if (data.contact_email !== undefined) {
      const cleanEmail = data.contact_email.trim().toLowerCase();
      if (!isValidEmail(cleanEmail)) throw new Error("Enter a valid contact email.");
      patch["contact_email"] = cleanEmail;
    }
    if (data.theme !== undefined) patch["theme"] = data.theme;
    if (data.request_notifications !== undefined)
      patch["request_notifications"] = data.request_notifications;
    if (data.account_notifications !== undefined)
      patch["account_notifications"] = data.account_notifications;

    const { error } = await admin.from("owner_settings").update(patch).eq("id", 1);
    if (error) {
      throw new Error("Failed to save owner settings.");
    }

    await logPlatformActivity(admin, {
      actorUserId: ownerUser.id,
      text: "Updated owner settings",
      kind: "Settings",
    });

    return { ok: true };
  });

export const crmVerifyActiveAccountFn = createServerFn({ method: "GET" }).handler(async () => {
  const { requireActiveCrmUser } = await import("../server/supabase-admin");
  const token = await readBearerToken();
  const { profile, admin } = await requireActiveCrmUser(token);

  const { data: existingSettings } = await admin
    .from("user_settings")
    .select("*")
    .eq("user_id", profile.id)
    .maybeSingle();

  let settings = existingSettings;
  if (!settings) {
    const { data: created } = await admin
      .from("user_settings")
      .insert({ user_id: profile.id })
      .select("*")
      .single();
    settings = created;
  }

  return {
    profile: {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      roleTitle: profile.role_title,
      status: profile.status,
    },
    settings: {
      theme: (settings?.theme ?? "system") as ThemePreference,
      deadlines: Boolean(settings?.deadlines_enabled ?? true),
      reports: Boolean(settings?.reports_enabled ?? true),
      defaultPriority: (settings?.default_priority ?? "Medium") as
        "Low" | "Medium" | "High" | "Urgent",
      defaultStatus: (settings?.default_status ?? "Pending") as
        "Pending" | "In Progress" | "On Hold" | "Blocked",
    },
  };
});

export const crmSaveVaultSecretFn = createServerFn({ method: "POST" })
  .validator((input: { vaultItemId: string; secret: string }) => input)
  .handler(async ({ data }) => {
    const [{ requireActiveCrmUser }, { encryptVaultSecret }] = await Promise.all([
      import("../server/supabase-admin"),
      import("../server/vault-crypto"),
    ]);

    if (!data.secret) {
      throw new Error("Password cannot be empty.");
    }

    const token = await readBearerToken();
    const { user, admin, env } = await requireActiveCrmUser(token);

    if (!env.vaultEncryptionKey) {
      throw new Error("Vault encryption is not configured on the server.");
    }

    const { data: item } = await admin
      .from("vault_items")
      .select("id, type")
      .eq("id", data.vaultItemId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!item || item.type !== "credential") {
      throw new Error("Vault credential record not found.");
    }

    const { ciphertext, iv } = await encryptVaultSecret(data.secret, env.vaultEncryptionKey);

    const { error } = await admin.from("vault_secrets").upsert(
      {
        vault_item_id: item.id,
        user_id: user.id,
        encrypted_secret: ciphertext,
        secret_iv: iv,
        key_version: 1,
      },
      { onConflict: "vault_item_id" },
    );

    if (error) {
      throw new Error("Could not store encrypted credential.");
    }

    return { ok: true };
  });

export const crmRevealVaultSecretFn = createServerFn({ method: "POST" })
  .validator((input: { vaultItemId: string }) => input)
  .handler(async ({ data }) => {
    const [{ requireActiveCrmUser }, { decryptVaultSecret }] = await Promise.all([
      import("../server/supabase-admin"),
      import("../server/vault-crypto"),
    ]);

    const token = await readBearerToken();
    const { user, admin, env } = await requireActiveCrmUser(token);

    if (!env.vaultEncryptionKey) {
      throw new Error("Vault encryption is not configured on the server.");
    }

    const { data: row } = await admin
      .from("vault_secrets")
      .select("encrypted_secret, secret_iv")
      .eq("vault_item_id", data.vaultItemId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!row) {
      throw new Error("No stored password found for this credential.");
    }

    const secret = await decryptVaultSecret(
      row.encrypted_secret,
      row.secret_iv,
      env.vaultEncryptionKey,
    );

    return { secret };
  });
