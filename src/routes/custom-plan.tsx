import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import CustomPlanOrder from "@/pages/CustomPlanOrder";

export const Route = createFileRoute("/custom-plan")({
  component: () => (
    <ProtectedRoute>
      <CustomPlanOrder />
    </ProtectedRoute>
  ),
});
