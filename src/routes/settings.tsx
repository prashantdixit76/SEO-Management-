import { createFileRoute } from "@tanstack/react-router";
import { SettingsView } from "@/features/workspace/settings-auth";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/settings")({
  head: () =>
    pageHead(
      "Settings",
      "Personalize your NWP profile, workspace appearance, reminders and task defaults.",
    ),
  component: SettingsView,
});
