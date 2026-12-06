import { createFileRoute, redirect } from "@tanstack/react-router";
// Keep legacy source and URLs; the old control panel is no longer a third access area.
export const Route = createFileRoute("/backend")({
  ssr: false,
  beforeLoad: ({ location }) => {
    if (location.pathname.endsWith("/profile"))
      throw redirect({ to: "/admin/profile", replace: true });
    if (location.pathname.endsWith("/settings"))
      throw redirect({ to: "/admin/settings", replace: true });
    if (location.pathname.endsWith("/activity-logs"))
      throw redirect({ to: "/admin/activity-logs", replace: true });
    throw redirect({ to: "/admin", replace: true });
  },
});
