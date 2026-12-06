import { createFileRoute } from "@tanstack/react-router";
import { OwnerDashboard } from "@/features/owner/dashboard";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/admin/dashboard")({
  head: () =>
    pageHead(
      "Owner Dashboard",
      "NWP platform overview: registered users, approvals and account activity.",
    ),
  component: OwnerDashboard,
});
