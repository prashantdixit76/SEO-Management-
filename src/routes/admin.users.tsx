import { createFileRoute } from "@tanstack/react-router";
import { UsersView } from "@/features/owner/management";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/admin/users")({
  head: () => pageHead("User Management", "Manage regular NWP user accounts, details and access."),
  component: UsersView,
});
