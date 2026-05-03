import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { addDoc, collection, doc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { toast } from "sonner";
import { Copy, Upload, CheckCircle, AlertTriangle, Loader2, ShieldCheck, Zap, Globe2, UserCheck } from "lucide-react";

const PLAN_USD: Record<string, number> = { Pro: 2, Premium: 6, Elite: 20 };

const CryptoPayment: React.FC = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const planKey = params.get("plan") || "Pro";
  const usd = PLAN_USD[planKey] || 2;

  const [coinName, setCoinName] = useState("USDT (TRC20)");
  const [wallet, setWallet] = useState("Loading...");
  const [network, setNetwork] = useState("TRC20");
  const [qrUrl, setQrUrl] = useState("");

  const [txid, setTxid] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "crypto"), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setCoinName(d.coinName || "USDT (TRC20)");
        setWallet(d.walletAddress || "Not configured");
        setNetwork(d.network || "TRC20");
        setQrUrl(d.qrUrl || "");
      } else {
        setWallet("Not configured");
      }
    });
    return () => unsub();
  }, []);

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  };

  const onFile = (f: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast.error("Please upload an image");
    if (f.size > 5 * 1024 * 1024) return toast.error("Image must be under 5MB");
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async () => {
    if (!txid.trim()) return toast.error("Transaction ID required");
    if (!file) return toast.error("Upload payment screenshot");
    if (!userData?.uid) return toast.error("Login required");

    setSubmitting(true);
    setUploading(true);
    try {
      const screenshotUrl = await uploadToCloudinary(file);
      setUploading(false);

      // --- CRITICAL FIX ACCORDING TO FIREBASE RULES ---
      await addDoc(collection(db, "crypto_orders"), {
        uid: userData.numericUid || "",
        firebaseUid: userData.uid, // Required for isValidOrder()
        name: userData.displayName || "User",
        email: userData.email || "",
        plan: planKey,
        amount: usd,
        currency: "USD",
        coin: coinName,
        network,
        walletAddress: wallet,
        txHash: txid.trim(),      // Matches rule: request.resource.data.txHash
        screenshotUrl,
        status: "pending",        // Matches rule: status == 'pending'
        createdAt: serverTimestamp(), // Matches rule: createdAt == request.time
      });

      setSuccess(true);
      
      // Send auto-notification
      setTimeout(async () => {
        try {
          await addDoc(collection(db, "admin_messages"), {
            user_uid: userData.numericUid || "",
            message: `Dear ${userData.displayName || "User"},\n\nYour Crypto Payment (${planKey} Plan) is received. Verification takes 6-24 hours.\n\n— SecretGPV Official`,
            is_seen: false, 
            verify_enabled: false, 
            credits: 0, 
            timestamp: serverTimestamp(),
          });
        } catch (e) { console.error(e); }
      }, 3000);

      setTimeout(() => navigate("/dashboard"), 3500);
    } catch (e: any) {
      console.error("Submission Error:", e);
      toast.error(e.message || "Permission Denied. Please check Firestore Rules.");
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 z-[9999] bg-[#0a0f1c] flex items-center justify-center px-6 text-center">
        <div className="animate-in fade-in zoom-in duration-300">
          <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-5 border border-emerald-500/30">
            <CheckCircle className="w-12 h-12 text-emerald-500" />
          </div>
          <h1 className="text-2xl font-bold mb-3">Application Sent!</h1>
          <p className="text-white/50 text-sm">Verifying your payment in 6-24 hours.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0f1c] text-white px-4 py-6 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-emerald-500/10 blur-[140px]" />
      
      <div className="relative max-w-lg mx-auto">
        <button onClick={() => navigate("/pricing")} className="text-white/50 hover:text-white text-sm">← Back to Plans</button>

        <div className="mt-4 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold text-emerald-300 uppercase tracking-widest">
            <Globe2 className="w-3 h-3" /> Secure Payment
          </div>
          <h1 className="text-2xl font-bold mt-3">Transfer {coinName}</h1>
          <p className="text-white/50 text-sm">Pay <span className="text-emerald-400 font-bold">${usd}</span> for {planKey} Plan</p>
        </div>

        {/* Info Card */}
        <div className="mt-6 p-4 rounded-2xl bg-white/5 border border-white/10 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-white/70">
            Ensure you use the <span className="text-yellow-400 font-bold">{network}</span> network. Using any other network will result in loss of funds.
          </div>
        </div>

        {/* QR & Address */}
        <div className="mt-4 p-6 rounded-[2.5rem] bg-white/5 border border-white/10 backdrop-blur-xl">
          {qrUrl ? (
            <div className="bg-white p-4 rounded-3xl w-fit mx-auto mb-6 shadow-2xl">
              <img src={qrUrl} alt="QR" className="w-44 h-44" />
            </div>
          ) : (
             <div className="w-44 h-44 bg-white/5 mx-auto mb-6 rounded-3xl flex items-center justify-center text-white/20 text-xs">QR Not Available</div>
          )}

          <div className="space-y-4">
             <div className="p-4 rounded-2xl bg-black/40 border border-white/5">
                <p className="text-[10px] text-white/40 mb-1 uppercase font-bold tracking-widest">Network</p>
                <p className="text-sm font-semibold text-white">{network}</p>
             </div>
             <div className="p-4 rounded-2xl bg-black/40 border border-white/5">
                <p className="text-[10px] text-white/40 mb-1 uppercase font-bold tracking-widest">Wallet Address</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-emerald-400 truncate">{wallet}</span>
                  <button onClick={() => copy(wallet, "Address")} className="p-2 bg-emerald-500/20 rounded-lg"><Copy className="w-4 h-4 text-emerald-400" /></button>
                </div>
             </div>
          </div>
        </div>

        {/* Form */}
        <div className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-bold text-white/40 uppercase ml-1">Transaction Hash (TXID)</label>
            <input
              value={txid}
              onChange={(e) => setTxid(e.target.value)}
              placeholder="Paste your transaction ID"
              className="w-full mt-1.5 bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-sm outline-none focus:border-emerald-500/50 transition-all"
            />
          </div>

          <div 
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-white/10 rounded-3xl p-8 text-center bg-white/[0.02] hover:bg-white/[0.04] transition-all cursor-pointer"
          >
            {preview ? (
              <img src={preview} alt="Preview" className="max-h-40 mx-auto rounded-xl shadow-lg" />
            ) : (
              <div className="space-y-2">
                <Upload className="w-8 h-8 text-white/20 mx-auto" />
                <p className="text-sm text-white/50">Upload Screenshot</p>
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0] || null)} />
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full mt-8 py-4 rounded-2xl font-bold text-white shadow-lg active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
          style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
        >
          {submitting ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</> : "Submit Payment Request"}
        </button>

        <div className="flex justify-center gap-4 mt-8 opacity-40 grayscale">
          <ShieldCheck className="w-5 h-5" />
          <Zap className="w-5 h-5" />
          <UserCheck className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};

export default CryptoPayment;
      
