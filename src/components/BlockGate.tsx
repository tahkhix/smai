import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Ban, ShieldAlert } from "lucide-react";

/**
 * Full-screen block overlay shown when an admin has marked a user
 * `blocked: true` in their Firestore user document. Cannot be bypassed.
 */
const BlockGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userData } = useAuth();
  const blocked = !!(userData as any)?.blocked;
  if (!blocked) return <>{children}</>;

  const reason =
    (userData as any)?.blockReason || "For fake screenshot sending";

  return (
    <div className="fixed inset-0 z-[99998] bg-[#070b16] text-white flex items-center justify-center px-4 overflow-hidden">
      <div className="pointer-events-none absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-red-500/30 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-[420px] h-[420px] rounded-full bg-red-700/20 blur-[120px]" />

      <div className="relative max-w-md w-full rounded-3xl border border-red-500/30 bg-white/5 backdrop-blur-2xl p-8 sm:p-10 shadow-[0_30px_80px_-20px_rgba(220,38,38,0.4)] text-center">
        <div className="flex justify-center mb-5">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-600/30 to-red-900/30 border border-red-500/30 flex items-center justify-center">
              <Ban className="w-10 h-10 text-red-400" />
            </div>
            <div className="absolute -inset-1 rounded-2xl border border-red-400/40 animate-ping" />
          </div>
        </div>

        <h1 className="text-3xl font-extrabold mb-3 text-red-400">
          You have been Blocked
        </h1>
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-left mb-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-red-300 mb-1">
            <ShieldAlert className="w-3.5 h-3.5" /> Reason
          </div>
          <p className="text-sm text-white/80">{reason}</p>
        </div>
        <p className="text-xs text-white/40">
          Your access to SecretGPV has been suspended. If you believe this is
          a mistake, contact support.
        </p>
      </div>
    </div>
  );
};

export default BlockGate;
