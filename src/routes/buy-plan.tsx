import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import BuyPlan from "@/pages/BuyPlan";

export const Route = createFileRoute("/buy-plan")({
  component: () => (
    <ProtectedRoute>
      <BuyPlan />
    </ProtectedRoute>
  ),
});
