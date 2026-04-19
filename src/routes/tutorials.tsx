import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import Tutorials from "@/pages/Tutorials";

export const Route = createFileRoute("/tutorials")({
  component: () => (
    <ProtectedRoute>
      <Tutorials />
    </ProtectedRoute>
  ),
});
