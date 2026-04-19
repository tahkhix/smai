import React from "react";
import { useSearchParams, Navigate } from "@/lib/router-shim";

/**
 * Legacy /billing route — the Redeem Code system has been removed.
 * Buy Plan flow now lives at /buy-plan, so we redirect there preserving the plan param.
 */
const Billing: React.FC = () => {
  const [searchParams] = useSearchParams();
  const plan = searchParams.get("plan") || "Pro";
  return <Navigate to={`/buy-plan?plan=${encodeURIComponent(plan)}`} replace />;
};

export default Billing;
