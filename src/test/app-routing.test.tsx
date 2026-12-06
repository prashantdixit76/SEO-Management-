import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches the eight requested owner pages separately from the CRM", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const path of [
      "/admin",
      "/admin/dashboard",
      "/admin/users",
      "/admin/requests",
      "/admin/accounts",
      "/admin/activity-logs",
      "/admin/profile",
      "/admin/settings",
    ]) {
      const matches = router.matchRoutes(path);
      expect(matches.some((match) => match.routeId === "/admin")).toBe(true);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
    expect(router.matchRoutes("/").some((match) => match.routeId === "/admin")).toBe(false);
    expect(router.matchRoutes("/reset-password").at(-1)?.routeId).toBe("/reset-password");
  });
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("keeps all admin pages under the separate backend layout", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const path of [
      "/backend",
      "/backend/dashboard",
      "/backend/projects",
      "/backend/tasks",
      "/backend/task-templates",
      "/backend/categories",
      "/backend/notifications",
      "/backend/reports",
      "/backend/vault",
      "/backend/files",
      "/backend/activity-logs",
      "/backend/settings",
      "/backend/profile",
    ]) {
      const matches = router.matchRoutes(path);
      expect(matches.some((match) => match.routeId === "/backend")).toBe(true);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
    expect(router.matchRoutes("/").some((match) => match.routeId === "/backend")).toBe(false);
  });
});
