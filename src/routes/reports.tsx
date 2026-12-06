import { createFileRoute } from "@tanstack/react-router";
import { ReportsView } from "@/features/workspace/calendar-reports";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/reports")({
  head: () =>
    pageHead(
      "Reports & Reminders",
      "Keep manual SEO reporting on schedule with monthly reminders, report links and completion tracking.",
    ),
  component: ReportsView,
});
