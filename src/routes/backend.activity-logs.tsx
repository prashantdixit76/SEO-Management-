import { createFileRoute } from "@tanstack/react-router";
import { AdminActivity } from "@/features/admin/files-activity";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/backend/activity-logs")({
  head: () =>
    pageHead(
      "Admin activity logs",
      "Search the history of demo project, task, file and settings changes.",
    ),
  component: AdminActivity,
});
