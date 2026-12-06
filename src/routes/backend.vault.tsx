import { createFileRoute } from "@tanstack/react-router";
import { VaultView } from "@/features/workspace/vault";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/backend/vault")({
  head: () =>
    pageHead(
      "Admin vault management",
      "Manage dummy project credentials, important links, simulated documents and special instructions.",
    ),
  component: VaultView,
});
