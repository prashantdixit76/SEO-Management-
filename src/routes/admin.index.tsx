import { createFileRoute } from "@tanstack/react-router";
import { OwnerLogin } from "@/features/owner/auth";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/admin/")({
  head: () =>
    pageHead("Owner Admin Login", "Sign in to the single-owner NWP platform control panel."),
  component: OwnerLogin,
});
