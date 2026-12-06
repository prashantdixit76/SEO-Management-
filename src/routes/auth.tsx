import { createFileRoute } from "@tanstack/react-router";
import { AuthView } from "@/features/workspace/settings-auth";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead("Sign in", "Sign in to your NWP personal workspace or explore the frontend demo."),
  component: AuthView,
});
