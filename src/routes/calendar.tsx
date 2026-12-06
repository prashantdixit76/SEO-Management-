import { createFileRoute } from "@tanstack/react-router";
import { CalendarView } from "@/features/workspace/calendar-reports";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/calendar")({
  head: () =>
    pageHead(
      "Calendar",
      "See task deadlines, project timelines and monthly report reminders at a glance.",
    ),
  component: CalendarView,
});
