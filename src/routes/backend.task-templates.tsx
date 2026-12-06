import { createFileRoute } from "@tanstack/react-router";
import { AdminTemplates } from "@/features/admin/templates-categories";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/backend/task-templates")({
  head: () =>
    pageHead(
      "Admin task templates",
      "Manage optional SEO task templates and their category, priority and deadline defaults.",
    ),
  component: AdminTemplates,
});
