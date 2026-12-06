import { createFileRoute } from "@tanstack/react-router";
import { AdminProfile } from "@/features/admin/settings";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/backend/profile")({
  head: () =>
    pageHead(
      "Admin profile",
      "Manage your separate NWP admin demo profile and account preferences.",
    ),
  component: AdminProfile,
});
