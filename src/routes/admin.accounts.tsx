import { createFileRoute } from "@tanstack/react-router";
import { UsersView } from "@/features/owner/management";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/admin/accounts")({
  head: () =>
    pageHead(
      "Account Management",
      "Manage NWP account activation, suspension and password recovery.",
    ),
  component: () => <UsersView accounts />,
});
