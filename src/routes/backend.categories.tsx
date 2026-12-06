import { createFileRoute } from "@tanstack/react-router";
import { AdminCategories } from "@/features/admin/templates-categories";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/backend/categories")({
  head: () =>
    pageHead(
      "Admin categories and targets",
      "Configure independent project targets and global category suggestions.",
    ),
  component: AdminCategories,
});
