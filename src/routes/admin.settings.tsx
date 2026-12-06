import { createFileRoute } from "@tanstack/react-router";
import { OwnerSettings } from "@/features/owner/settings";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/admin/settings")({
  head: () =>
    pageHead("Owner Settings", "NWP owner appearance, preferences and registration policy."),
  component: OwnerSettings,
});
