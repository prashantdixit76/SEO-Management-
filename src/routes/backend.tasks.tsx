import { createFileRoute } from "@tanstack/react-router";
import { AdminTasks } from "@/features/admin/management";
import { pageHead } from "@/features/workspace/metadata";
interface Search {
  project?: string;
}
export const Route = createFileRoute("/backend/tasks")({
  validateSearch: (search: Record<string, unknown>): Search =>
    typeof search["project"] === "string" ? { project: search["project"] } : {},
  head: () =>
    pageHead(
      "Admin task management",
      "Manage all NWP tasks, categories, priorities, statuses and deadlines.",
    ),
  component: TasksPage,
});
function TasksPage() {
  const { project } = Route.useSearch();
  return <AdminTasks {...(project ? { projectId: project } : {})} />;
}
