import { createFileRoute } from "@tanstack/react-router";
import ViewVault from "@/pages/ViewVault";

export const Route = createFileRoute("/v/$vaultId")({
  component: ViewVault,
});
