import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { toast } from "sonner";
import {
  Copy,
  Upload,
  CheckCircle,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  Zap,
  Globe2,
  UserCheck,
} from "lucide-react";

const PLAN_USD: Record<string, number> = {
  Pro: 2,
  Premium: 6,
  Elite: 20,
};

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
    if (!f.type.startsWith("image/"))
      return toast.error("Please upload an image");
    if (f.size > 5 * 1024 * 1024)
      return toast.error("Image must be under 5MB");

    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async () => {
    if (!txid.trim()) return toast.error("Transaction ID required");
    if (!file) return toast.error("Upload payment screenshot");
    if (!userData) return toast.error("Login required");

    setSubmitting(true);
    setUploading(true);

    try {
      const screenshotUrl = await uploadToCloudinary(file);
      setUploading(false);

      await addDoc(collection(db, "crypto_orders"), {
        uid: userData.numericUid || "",
        firebaseUid: userData.uid,
        name: userData.displayName || "",
        email: userData.email || "",
        plan: planKey,
        amount: usd,
        currency: "USD",
        coin: coinName,
        network,
        walletAddress: wallet,
        txHash: txid.trim(),
        txid: txid.trim(),
        screenshotUrl,
        status: "pending",
        createdAt: serverTimestamp(),
      });

      setSuccess(true);

      setTimeout(async () => {
        await addDoc(collection(db, "admin_messages"), {
          user_uid: userData.numericUid || "",
          message: `Dear ${
            userData.displayName || "User"
          },\n\nYour crypto payment request has been submitted.\nWe will verify within 6–24 hours.\n\n— SecretGPV Official`,
          is_seen: false,
          verify_enabled: false,
          credits: 0,
          timestamp: serverTimestamp(),
        });
      }, 2000);

      setTimeout(() => navigate("/dashboard"), 3500);
    } catch (e: any) {
      toast.error(e.message || "Error submitting payment");
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80">
        <div className="text-center">
          <CheckCircle className="w-14 h-14 text-green-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold">Payment Submitted</h2>
          <p className="text-white/60 text-sm">
            Processing within 6–24 hours
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-white px-4 py-6 relative overflow-hidden">

      {/* TRANSPARENT PAGE BACKGROUND (IMPORTANT FIX) */}
      <div className="pointer-events-none absolute inset-0 bg-transparent" />

      {/* SOFT GLOW ONLY (DOES NOT BLOCK COINS) */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-emerald-400/10 blur-[160px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-cyan-400/10 blur-[160px]" />

      <div className="relative max-w-lg mx-auto">

        <Link className="text-white/60 text-sm" to="/pricing">
          ← Back
        </Link>

        <div className="text-center mt-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs backdrop-blur-md">
            <Globe2 className="w-3 h-3" />
            Crypto Payment
          </div>

          <h1 className="text-2xl font-bold mt-3">
            Pay with {coinName}
          </h1>

          <p className="text-white/60 text-sm">
            {planKey} Plan •{" "}
            <span className="text-emerald-400 font-bold">${usd}</span>
          </p>
        </div>

        {/* WARNING */}
        <div className="mt-5 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
          <div className="flex gap-2">
            <AlertTriangle className="text-red-400 w-5 h-5" />
            <div className="text-xs text-red-200">
              <p className="font-bold">Send only correct network</p>
              <p>{network}</p>
            </div>
          </div>
        </div>

        {/* QR */}
        <div className="mt-5 p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl text-center">
          {qrUrl ? (
            <img
              src={qrUrl}
              className="w-56 h-56 mx-auto rounded-2xl bg-white p-3"
            />
          ) : (
            <div className="w-56 h-56 mx-auto flex items-center justify-center text-white/30">
              No QR
            </div>
          )}
        </div>

        {/* WALLET */}
        <div className="mt-4 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
          <code className="text-emerald-300 break-all text-xs">
            {wallet}
          </code>
        </div>

        {/* TXID */}
        <input
          value={txid}
          onChange={(e) => setTxid(e.target.value)}
          placeholder="TXID"
          className="mt-4 w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 backdrop-blur-xl"
        />

        {/* UPLOAD */}
        <div
          onClick={() => fileRef.current?.click()}
          className="mt-4 p-6 text-center border border-white/10 rounded-2xl bg-white/5 backdrop-blur-xl cursor-pointer"
        >
          {preview ? (
            <img src={preview} className="max-h-48 mx-auto rounded-xl" />
          ) : (
            <>
              <Upload className="mx-auto w-8 h-8 text-white/40" />
              <p className="text-sm">Upload Screenshot</p>
            </>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          hidden
          accept="image/*"
          onChange={(e) => onFile(e.target.files?.[0] || null)}
        />

        {/* BUTTON */}
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full mt-5 py-3 rounded-2xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 text-black"
        >
          Submit Payment
        </button>

      </div>
    </div>
  );
};

export default CryptoPayment;
