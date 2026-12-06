import { createFileRoute } from "@tanstack/react-router";
import { RequestsView } from "@/features/owner/management";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/admin/requests")({
  head: () => pageHead("Registration Requests", "Review and approve requests to join NWP."),
  component: RequestsView,
});
