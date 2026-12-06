import { createFileRoute } from "@tanstack/react-router";
import { AdminFiles } from "@/features/admin/files-activity";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/backend/files")({
  head: () =>
    pageHead(
      "Admin file management",
      "Manage simulated project file records, temporary previews and upload metadata.",
    ),
  component: AdminFiles,
});
