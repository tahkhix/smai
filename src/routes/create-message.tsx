import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import CreateMessage from "@/pages/CreateMessage";

export const Route = createFileRoute("/create-message")({
  component: () => (
    <ProtectedRoute>
      <CreateMessage />
    </ProtectedRoute>
  ),
});
