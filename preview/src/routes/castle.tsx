import { createFileRoute } from "@tanstack/react-router";
import { CastleApp } from "@/castle/ui";

export const Route = createFileRoute("/castle")({
  component: CastlePage,
});

function CastlePage() {
  return <CastleApp />;
}
