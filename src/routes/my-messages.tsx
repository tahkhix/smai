import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import MyMessages from "@/pages/MyMessages";

export const Route = createFileRoute("/my-messages")({
  component: () => (
    <ProtectedRoute>
      <MyMessages />
    </ProtectedRoute>
  ),
});
