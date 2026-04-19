import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import Billing from "@/pages/Billing";

export const Route = createFileRoute("/billing")({
  component: () => (
    <ProtectedRoute>
      <Billing />
    </ProtectedRoute>
  ),
});
