import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboard } from "@/features/admin/dashboard";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/backend/dashboard")({
  head: () =>
    pageHead(
      "Admin dashboard",
      "Dynamic application statistics, project distribution, task priorities and system overview for NWP.",
    ),
  component: AdminDashboard,
});
