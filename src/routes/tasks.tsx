import { createFileRoute } from "@tanstack/react-router";
import { Tasks } from "@/features/workspace/projects";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/tasks")({
  head: () =>
    pageHead(
      "My Tasks",
      "Plan, prioritize and complete your SEO and digital marketing tasks in NWP.",
    ),
  component: Tasks,
});
