import { createFileRoute } from "@tanstack/react-router";
import { AdminNotifications } from "@/features/admin/notifications-reports";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/backend/notifications")({
  head: () =>
    pageHead(
      "Admin notifications",
      "Manage NWP deadline alerts, overdue tasks, report reminders and notification preferences.",
    ),
  component: AdminNotifications,
});
