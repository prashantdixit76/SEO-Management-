import { createFileRoute } from "@tanstack/react-router";
import { AdminProjects } from "@/features/admin/management";
import { pageHead } from "@/features/workspace/metadata";
interface Search {
  project?: string;
  create?: boolean;
}
export const Route = createFileRoute("/backend/projects")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    ...(typeof search["project"] === "string" ? { project: search["project"] } : {}),
    ...(search["create"] === true || search["create"] === "true" ? { create: true } : {}),
  }),
  head: () =>
    pageHead(
      "Admin project management",
      "View, create, edit, archive and delete NWP demo projects.",
    ),
  component: ProjectsPage,
});
function ProjectsPage() {
  const search = Route.useSearch();
  return (
    <AdminProjects
      {...(search.project ? { openProject: search.project } : {})}
      {...(search.create ? { create: true } : {})}
    />
  );
}
