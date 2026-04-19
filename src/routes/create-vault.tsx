import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import CreateVault from "@/pages/CreateVault";

export const Route = createFileRoute("/create-vault")({
  component: () => (
    <ProtectedRoute>
      <CreateVault />
    </ProtectedRoute>
  ),
});
