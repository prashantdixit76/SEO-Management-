import { createFileRoute } from "@tanstack/react-router";
import { OwnerProfile } from "@/features/owner/settings";
import { pageHead } from "@/features/workspace/metadata";
export const Route = createFileRoute("/admin/profile")({
  head: () => pageHead("Owner Profile", "Independent profile for the single NWP platform owner."),
  component: OwnerProfile,
});
