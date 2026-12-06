import { createFileRoute } from "@tanstack/react-router";
import { AdminLogin } from "@/features/admin/auth";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/backend/")({
  head: () =>
    pageHead(
      "Admin sign in",
      "Access the separate NWP application control panel. Frontend demo authentication only.",
    ),
  component: AdminLogin,
});
