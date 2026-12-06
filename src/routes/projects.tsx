import { createFileRoute } from "@tanstack/react-router";
import { Projects } from "@/features/workspace/projects";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/projects")({
  head: () =>
    pageHead(
      "Projects",
      "Manage every client project, timeline and deliverable in your NWP workspace.",
    ),
  component: Projects,
});
