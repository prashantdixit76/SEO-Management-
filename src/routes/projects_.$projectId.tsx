import { createFileRoute } from "@tanstack/react-router";
import { ProjectDetail } from "@/features/workspace/projects";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/projects_/$projectId")({
  head: ({ params }) =>
    pageHead(
      `Project workspace ${params.projectId}`,
      "Project details, tasks, SEO targets and organized project resources in NWP.",
    ),
  component: ProjectPage,
});
function ProjectPage() {
  const { projectId } = Route.useParams();
  return <ProjectDetail id={projectId} />;
}
