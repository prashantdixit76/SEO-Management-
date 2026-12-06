import { createFileRoute } from "@tanstack/react-router";
import { VaultView } from "@/features/workspace/vault";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/vault")({
  head: () =>
    pageHead(
      "Project Vault",
      "Organize demo project credentials, documents, important links and special instructions.",
    ),
  component: VaultView,
});
