import { createFileRoute } from "@tanstack/react-router";
import { AdminSettings } from "@/features/admin/settings";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/backend/settings")({
  head: () =>
    pageHead(
      "Admin application settings",
      "Manage application branding, themes, reminders, demo data exports and integration status.",
    ),
  component: AdminSettings,
});
