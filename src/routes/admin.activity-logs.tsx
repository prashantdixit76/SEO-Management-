import { createFileRoute } from "@tanstack/react-router";
import { OwnerActivity } from "@/features/owner/dashboard";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/admin/activity-logs")({
  head: () =>
    pageHead(
      "Owner Activity Logs",
      "Review NWP registrations, approvals, account changes and sign-ins.",
    ),
  component: OwnerActivity,
});
