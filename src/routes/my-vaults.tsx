import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MyVaults from "@/pages/MyVaults";

export const Route = createFileRoute("/my-vaults")({
  component: () => (
    <ProtectedRoute>
      <MyVaults />
    </ProtectedRoute>
  ),
});
