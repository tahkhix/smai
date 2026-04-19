import { createFileRoute } from "@tanstack/react-router";
import ViewMessage from "@/pages/ViewMessage";

export const Route = createFileRoute("/m/$messageId")({
  component: ViewMessage,
});
