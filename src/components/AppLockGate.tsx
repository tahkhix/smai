import React, { useEffect, useRef, useState } from "react";
import { Shield, Loader2, LifeBuoy, LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePin } from "@/contexts/PinContext";
import { verifyPin, resetPinWithRecovery } from "@/lib/pinSecurity";
import { toast } from "sonner";
import logoSrc from "@/assets/logo.png";

const Dot: React.FC<{ filled: boolean; shake?: boolean }> = ({ filled, shake }) => (
  <div className={`w-3.5 h-3.5 rounded-full transition ${filled ? "bg-white" : "bg-white/15"} ${shake ? "animate-pulse" : ""}`} />
);

const AppLockGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, userData, logout } = useAuth();
  const { pinEnabled, locked, unlock, loading } = usePin();
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [recId, setRecId] = useState("");
  const [newPin1, setNewPin1] = useState("");
  const [newPin2, setNewPin2] = useState("");
  const [forgotErr, setForgotErr] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (locked) inputRef.current?.focus();
  }, [locked]);

  useEffect(() => {
    if (pin.length === 4 && !busy) handleVerify(pin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin]);

  if (loading) return null;
  if (!pinEnabled || !locked) return <>{children}</>;

  const handleVerify = async (val: string) => {
    if (!user) return;
    setBusy(true);
    const ok = await verifyPin(user.uid, val);
    setBusy(false);
    if (ok) { unlock(); setPin(""); }
    else { setShake(true); setTimeout(() => { setShake(false); setPin(""); }, 400); toast.error("Wrong PIN"); }
  };

  const handleForgot = async () => {
    setForgotErr("");
    if (!user) return;
    if (recId.length !== 6) return setForgotErr("Recovery ID must be 6 digits");
    if (newPin1.length !== 4 || newPin1 !== newPin2) return setForgotErr("PINs do not match");
    setBusy(true);
    const ok = await resetPinWithRecovery(user.uid, recId, newPin1);
    setBusy(false);
    if (!ok) { setForgotErr("Invalid Recovery ID"); return; }
    toast.success("PIN reset successful");
    unlock();
  };

  return (
    <div className="fixed inset-0 z-[10000] bg-gradient-to-b from-[#0b1220] via-[#0f172a] to-[#0b1220] flex flex-col items-center justify-center p-6">
      <div className="absolute inset-0 opacity-30 pointer-events-none" style={{ background: "radial-gradient(circle at 30% 20%, rgba(34,197,94,0.15), transparent 50%), radial-gradient(circle at 70% 80%, rgba(59,130,246,0.15), transparent 50%)" }} />
      <div className="relative w-full max-w-sm flex flex-col items-center animate-in fade-in zoom-in-95 duration-300">
        <img src={logoSrc} alt="" className="w-14 h-14 rounded-2xl mb-5 shadow-2xl" />
        <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 backdrop-blur flex items-center justify-center mb-3">
          <Shield className="w-6 h-6 text-emerald-300" />
        </div>
        <h1 className="text-white text-xl font-semibold tracking-tight mb-1">App Locked</h1>
        <p className="text-white/50 text-xs mb-6">{userData?.displayName || userData?.email || "Enter your PIN"}</p>

        {!showForgot ? (
          <>
            <div onClick={() => inputRef.current?.focus()} className={`flex gap-3 mb-6 cursor-text ${shake ? "animate-[shake_0.4s]" : ""}`}>
              {[0, 1, 2, 3].map(i => <Dot key={i} filled={i < pin.length} />)}
            </div>
            <input
              ref={inputRef}
              type="tel"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              className="absolute opacity-0 pointer-events-none"
            />
            {busy && <Loader2 className="w-4 h-4 animate-spin text-white/40 mb-4" />}
            <button onClick={() => setShowForgot(true)} className="text-xs text-white/50 hover:text-white flex items-center gap-1.5 mt-2">
              <LifeBuoy className="w-3.5 h-3.5" /> Forgot PIN?
            </button>
          </>
        ) : (
          <div className="w-full space-y-3 animate-in fade-in duration-200">
            <input value={recId} onChange={e => setRecId(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit Recovery ID" inputMode="numeric" className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white text-center tracking-[0.3em] tabular-nums outline-none focus:ring-2 ring-amber-400/30" />
            <input value={newPin1} onChange={e => setNewPin1(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="New 4-digit PIN" inputMode="numeric" className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white text-center tracking-[0.3em] outline-none" />
            <input value={newPin2} onChange={e => setNewPin2(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="Confirm New PIN" inputMode="numeric" className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white text-center tracking-[0.3em] outline-none" />
            {forgotErr && <p className="text-xs text-red-400 text-center">{forgotErr}</p>}
            <button onClick={handleForgot} disabled={busy} className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold text-sm active:scale-[0.98] flex items-center justify-center gap-2">
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} Reset PIN
            </button>
            <button onClick={() => setShowForgot(false)} className="w-full text-xs text-white/50 hover:text-white">← Back to PIN</button>
          </div>
        )}

        <button onClick={logout} className="mt-8 text-[11px] text-white/30 hover:text-white/70 flex items-center gap-1.5">
          <LogOut className="w-3 h-3" /> Sign out
        </button>
      </div>
      <style>{`@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}`}</style>
    </div>
  );
};

export default AppLockGate;
