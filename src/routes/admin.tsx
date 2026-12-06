import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { OwnerShell } from "@/features/owner/shell";
import { ownerSupabaseService } from "@/features/owner/supabase-service";
import { getCrmSupabase } from "@/lib/supabase";

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    if (location.pathname === "/admin" || location.pathname === "/admin/") return;
    const ownerSession = await ownerSupabaseService.verifySession();
    if (!ownerSession) {
      const { data } = await getCrmSupabase().auth.getSession();
      if (data.session) throw redirect({ to: "/", replace: true });
      throw redirect({ to: "/admin", replace: true });
    }
  },
  component: OwnerLayout,
});

function OwnerLayout() {
  return (
    <OwnerShell>
      <Outlet />
    </OwnerShell>
  );
}
