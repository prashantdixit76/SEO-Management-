import { createFileRoute } from "@tanstack/react-router";
import { DemoRecovery } from "@/features/owner/auth";
import { pageHead } from "@/features/workspace/metadata";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { token?: string } =>
    typeof search["token"] === "string" ? { token: search["token"] } : {},
  head: () =>
    pageHead("Set Password", "Complete account setup or reset your NWP password securely."),
  component: RecoveryPage,
});

function RecoveryPage() {
  const { token } = Route.useSearch();
  return <DemoRecovery token={token ?? ""} />;
}
