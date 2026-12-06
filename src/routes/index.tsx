import { createFileRoute } from "@tanstack/react-router";
import { Overview } from "@/features/workspace/overview";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Overview",
      "Your personal SEO and digital marketing workspace. Track projects, tasks, progress and upcoming deadlines in NWP.",
    ),
  component: Overview,
});
