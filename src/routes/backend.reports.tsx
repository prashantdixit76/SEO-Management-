import { createFileRoute } from "@tanstack/react-router";
import { AdminReports } from "@/features/admin/notifications-reports";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/backend/reports")({
  head: () =>
    pageHead(
      "Admin report schedules",
      "Manage project-wise monthly reminders and manually completed reporting schedules.",
    ),
  component: AdminReports,
});
