import React, { useEffect, useRef, useState } from "react";
import { X, Shield, KeyRound, Download, AlertTriangle, CheckCircle2, Loader2, Trash2, RefreshCw, LifeBuoy, ToggleLeft, ToggleRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePin } from "@/contexts/PinContext";
import {
  setupPin, changePin, removePin, resetPinWithRecovery,
  setDownloadAllowed, downloadRecoveryPdf, getSecurity, markRecoveryDownloaded,
} from "@/lib/pinSecurity";
import { toast } from "sonner";

type Mode = "menu" | "setup" | "setup-confirm" | "recovery" | "change" | "forgot" | "remove";

interface Props { open: boolean; onClose: () => void; }

const Dot: React.FC<{ filled: boolean }> = ({ filled }) => (
  <div className={`w-3.5 h-3.5 rounded-full transition ${filled ? "bg-white" : "bg-white/15"}`} />
);

const PinPad: React.FC<{
  value: string;
  onChange: (v: string) => void;
  label: string;
  error?: string;
  autoFocus?: boolean;
}> = ({ value, onChange, label, error, autoFocus }) => {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (autoFocus) ref.current?.focus(); }, [autoFocus]);
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-xs text-white/50 uppercase tracking-wider">{label}</p>
      <div onClick={() => ref.current?.focus()} className="flex gap-2.5 cursor-text">
        {[0, 1, 2, 3].map(i => <Dot key={i} filled={i < value.length} />)}
      </div>
      <input
        ref={ref}
        type="tel"
        inputMode="numeric"
        maxLength={4}
        value={value}
        onChange={e => onChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
        className="absolute opacity-0 pointer-events-none"
      />
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
};

const PinModal: React.FC<Props> = ({ open, onClose }) => {
  const { user, userData } = useAuth();
  const { pinEnabled, downloadAllowed } = usePin();
  const [mode, setMode] = useState<Mode>("menu");
  const [pin1, setPin1] = useState("");
  const [pin2, setPin2] = useState("");
  const [oldPin, setOldPin] = useState("");
  const [recoveryInput, setRecoveryInput] = useState("");
  const [recoveryShown, setRecoveryShown] = useState<string | null>(null);
  const [recoveryDownloaded, setRecoveryDownloaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (open) {
      setMode("menu"); setPin1(""); setPin2(""); setOldPin("");
      setRecoveryInput(""); setRecoveryShown(null); setRecoveryDownloaded(false); setErr("");
    }
  }, [open]);

  if (!open || !user) return null;

  const close = () => { if (!busy) onClose(); };

  // ---------- ACTIONS ----------
  const doSetup = async () => {
    setErr("");
    if (pin1.length !== 4) return setErr("PIN must be 4 digits");
    setMode("setup-confirm");
  };

  const doSetupConfirm = async () => {
    setErr("");
    if (pin2 !== pin1) { setErr("PINs do not match"); setPin2(""); return; }
    setBusy(true);
    try {
      const { recoveryId } = await setupPin(user.uid, pin1);
      setRecoveryShown(recoveryId);
      setMode("recovery");
      toast.success("PIN activated");
    } catch (e: any) { setErr(e.message || "Failed"); }
    finally { setBusy(false); }
  };

  const doDownloadRecovery = async () => {
    if (!recoveryShown || recoveryDownloaded) return;
    downloadRecoveryPdf({ recoveryId: recoveryShown, userEmail: userData?.email, displayName: userData?.displayName });
    setRecoveryDownloaded(true);
    try { await markRecoveryDownloaded(user.uid); } catch {}
  };

  const doChange = async () => {
    setErr("");
    if (oldPin.length !== 4 || pin1.length !== 4 || pin2.length !== 4) return setErr("All PINs must be 4 digits");
    if (pin1 !== pin2) return setErr("New PINs do not match");
    setBusy(true);
    const ok = await changePin(user.uid, oldPin, pin1);
    setBusy(false);
    if (!ok) { setErr("Old PIN incorrect"); return; }
    toast.success("PIN updated");
    onClose();
  };

  const doForgot = async () => {
    setErr("");
    if (recoveryInput.length !== 6) return setErr("Recovery ID must be 6 digits");
    if (pin1.length !== 4 || pin2.length !== 4) return setErr("New PIN must be 4 digits");
    if (pin1 !== pin2) return setErr("New PINs do not match");
    setBusy(true);
    const ok = await resetPinWithRecovery(user.uid, recoveryInput, pin1);
    setBusy(false);
    if (!ok) { setErr("Invalid Recovery ID"); return; }
    toast.success("PIN reset successful");
    onClose();
  };

  const doRemove = async () => {
    setErr("");
    if (oldPin.length !== 4) return setErr("Enter current PIN");
    setBusy(true);
    const ok = await removePin(user.uid, oldPin);
    setBusy(false);
    if (!ok) { setErr("PIN incorrect"); return; }
    toast.success("PIN removed");
    onClose();
  };

  const toggleDownload = async () => {
    setBusy(true);
    try { await setDownloadAllowed(user.uid, !downloadAllowed); toast.success(`Downloads ${!downloadAllowed ? "enabled" : "disabled"}`); }
    finally { setBusy(false); }
  };

  // ---------- RENDER ----------
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div onClick={close} className="absolute inset-0 bg-black/70 backdrop-blur-xl" />
      <div className="relative w-full max-w-sm rounded-3xl border border-white/10 bg-gradient-to-b from-[#1a2332]/95 to-[#0f172a]/95 backdrop-blur-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex flex-col items-center pt-7 pb-4 px-6 border-b border-white/5">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-emerald-500/30 to-cyan-500/20 border border-emerald-400/20 flex items-center justify-center mb-3">
            <Shield className="w-7 h-7 text-emerald-300" />
          </div>
          <h2 className="text-white text-lg font-semibold tracking-tight">
            {mode === "menu" && (pinEnabled ? "Manage PIN" : "Set PIN")}
            {mode === "setup" && "Create PIN"}
            {mode === "setup-confirm" && "Confirm PIN"}
            {mode === "recovery" && "Recovery ID"}
            {mode === "change" && "Change PIN"}
            {mode === "forgot" && "Reset PIN"}
            {mode === "remove" && "Remove PIN"}
          </h2>
          <button onClick={close} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/60">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 min-h-[220px] flex flex-col">
          {mode === "menu" && (
            <div className="space-y-2">
              {!pinEnabled && (
                <button onClick={() => setMode("setup")} className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition active:scale-[0.98]">
                  <KeyRound className="w-5 h-5 text-emerald-300" />
                  <div className="text-left flex-1">
                    <p className="text-sm font-semibold text-white">Set up PIN</p>
                    <p className="text-[11px] text-white/50">Lock your dashboard</p>
                  </div>
                </button>
              )}
              {pinEnabled && (
                <>
                  <button onClick={() => setMode("change")} className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition active:scale-[0.98]">
                    <RefreshCw className="w-5 h-5 text-blue-300" />
                    <div className="text-left flex-1"><p className="text-sm font-semibold text-white">Change PIN</p></div>
                  </button>
                  <button onClick={() => setMode("forgot")} className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition active:scale-[0.98]">
                    <LifeBuoy className="w-5 h-5 text-amber-300" />
                    <div className="text-left flex-1"><p className="text-sm font-semibold text-white">Forgot PIN</p><p className="text-[11px] text-white/50">Reset using Recovery ID</p></div>
                  </button>
                  <button onClick={toggleDownload} disabled={busy} className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition active:scale-[0.98]">
                    {downloadAllowed ? <ToggleRight className="w-5 h-5 text-emerald-300" /> : <ToggleLeft className="w-5 h-5 text-white/40" />}
                    <div className="text-left flex-1"><p className="text-sm font-semibold text-white">Vault Downloads</p><p className="text-[11px] text-white/50">{downloadAllowed ? "Allowed" : "Blocked"}</p></div>
                  </button>
                  <button onClick={() => setMode("remove")} className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-red-500/5 hover:bg-red-500/10 border border-red-500/20 transition active:scale-[0.98]">
                    <Trash2 className="w-5 h-5 text-red-400" />
                    <div className="text-left flex-1"><p className="text-sm font-semibold text-red-300">Remove PIN</p></div>
                  </button>
                </>
              )}
            </div>
          )}

          {mode === "setup" && (
            <div className="flex-1 flex flex-col items-center justify-center gap-6">
              <PinPad label="Enter 4-digit PIN" value={pin1} onChange={setPin1} error={err} autoFocus />
              <button onClick={doSetup} disabled={pin1.length !== 4} className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold text-sm disabled:opacity-30 active:scale-[0.98] transition">Continue</button>
            </div>
          )}

          {mode === "setup-confirm" && (
            <div className="flex-1 flex flex-col items-center justify-center gap-6">
              <PinPad label="Re-enter PIN" value={pin2} onChange={setPin2} error={err} autoFocus />
              <button onClick={doSetupConfirm} disabled={busy || pin2.length !== 4} className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold text-sm disabled:opacity-30 active:scale-[0.98] transition flex items-center justify-center gap-2">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Activate PIN
              </button>
            </div>
          )}

          {mode === "recovery" && recoveryShown && (
            <div className="flex flex-col items-center gap-4">
              <div className="w-full p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-cyan-500/5 border border-emerald-400/20 text-center">
                <p className="text-[10px] text-emerald-300/70 uppercase tracking-widest mb-1">Your Recovery ID</p>
                <p className="text-3xl font-bold text-white tracking-[0.3em] tabular-nums">{recoveryShown}</p>
              </div>
              <div className="w-full p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                <p className="text-[11px] text-amber-200/90 leading-relaxed">The PIN cannot be recovered without this ID. Save the PDF — it can only be downloaded <b>one time</b>.</p>
              </div>
              <button
                onClick={doDownloadRecovery}
                disabled={recoveryDownloaded}
                className="w-full py-3 rounded-2xl bg-white text-[#0f172a] font-semibold text-sm disabled:opacity-40 active:scale-[0.98] transition flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" /> {recoveryDownloaded ? "Downloaded" : "Download Recovery PDF"}
              </button>
              <button onClick={onClose} className="text-xs text-white/50 hover:text-white">I've saved it — close</button>
            </div>
          )}

          {mode === "change" && (
            <div className="space-y-4">
              <PinPad label="Old PIN" value={oldPin} onChange={setOldPin} autoFocus />
              <PinPad label="New PIN" value={pin1} onChange={setPin1} />
              <PinPad label="Confirm New PIN" value={pin2} onChange={setPin2} error={err} />
              <button onClick={doChange} disabled={busy} className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold text-sm active:scale-[0.98] transition flex items-center justify-center gap-2">
                {busy && <Loader2 className="w-4 h-4 animate-spin" />} Update PIN
              </button>
            </div>
          )}

          {mode === "forgot" && (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-white/50 uppercase tracking-wider text-center mb-2">6-digit Recovery ID</p>
                <input value={recoveryInput} onChange={e => setRecoveryInput(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" inputMode="numeric" className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white text-center tracking-[0.3em] tabular-nums outline-none focus:ring-2 ring-amber-400/30" />
              </div>
              <PinPad label="New PIN" value={pin1} onChange={setPin1} />
              <PinPad label="Confirm New PIN" value={pin2} onChange={setPin2} error={err} />
              <button onClick={doForgot} disabled={busy} className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold text-sm active:scale-[0.98] transition flex items-center justify-center gap-2">
                {busy && <Loader2 className="w-4 h-4 animate-spin" />} Reset PIN
              </button>
            </div>
          )}

          {mode === "remove" && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                <p className="text-[11px] text-red-200/90">Removing your PIN will disable the lock screen.</p>
              </div>
              <PinPad label="Current PIN" value={oldPin} onChange={setOldPin} error={err} autoFocus />
              <button onClick={doRemove} disabled={busy} className="w-full py-3 rounded-2xl bg-gradient-to-r from-red-500 to-rose-600 text-white font-semibold text-sm active:scale-[0.98] transition flex items-center justify-center gap-2">
                {busy && <Loader2 className="w-4 h-4 animate-spin" />} Remove PIN
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PinModal;
