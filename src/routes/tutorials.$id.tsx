import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import TutorialPlayer from "@/pages/TutorialPlayer";

export const Route = createFileRoute("/tutorials/$id")({
  component: () => (
    <ProtectedRoute>
      <TutorialPlayer />
    </ProtectedRoute>
  ),
});
