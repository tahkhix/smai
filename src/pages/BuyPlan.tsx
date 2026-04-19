import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "@/lib/router-shim";
import { useAuth } from "@/contexts/AuthContext";
import { addDoc, collection, doc, getDoc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { toast } from "sonner";
import { ArrowLeft, Copy, Loader2, Upload, CheckCircle2, X } from "lucide-react";
import easypaisaLogo from "@/assets/easypaisa-logo.jpg";

type PlanKey = "Pro" | "Premium" | "Elite";

const USD_TO_PKR = 280;

const PLAN_PRICING: Record<PlanKey, { usd: number; pkr: number; finalPkr: number; specialNote?: string }> = {
  Pro: { usd: 2, pkr: 560, finalPkr: 500, specialNote: "Pro Plan just 500 PKR for Pakistani users 🎉" },
  Premium: { usd: 6, pkr: 6 * USD_TO_PKR, finalPkr: 6 * USD_TO_PKR },
  Elite: { usd: 20, pkr: 20 * USD_TO_PKR, finalPkr: 20 * USD_TO_PKR },
};

const BuyPlan: React.FC = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const planParam = (searchParams.get("plan") || "Pro") as PlanKey;
  const plan: PlanKey = ["Pro", "Premium", "Elite"].includes(planParam) ? planParam : "Pro";
  const pricing = PLAN_PRICING[plan];

  const [region, setRegion] = useState<"none" | "pk" | "intl">("none");

  const [receiver, setReceiver] = useState<{ name: string; number: string }>({ name: "", number: "" });
  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Live receiver settings
  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "payment"), (snap) => {
      if (snap.exists()) {
        const d = snap.data() as { receiverName?: string; receiverNumber?: string };
        setReceiver({ name: d.receiverName || "", number: d.receiverNumber || "" });
      }
    });
    return () => unsub();
  }, []);

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  const handleFile = (f: File) => {
    if (!f.type.startsWith("image/")) {
      toast.error("Please upload an image");
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      toast.error("Max 8 MB");
      return;
    }
    setFile(f);
    const reader = new FileReader();
    reader.onload = (e) => setFilePreview(e.target?.result as string);
    reader.readAsDataURL(f);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const submit = async () => {
    if (!userData) return toast.error("Please sign in first");
    if (!name.trim()) return toast.error("Enter your full name");
    if (!number.trim()) return toast.error("Enter your EasyPaisa number");
    if (!file) return toast.error("Upload payment screenshot");

    setSubmitting(true);
    try {
      // Verify cloudinary configured
      const cloudSnap = await getDoc(doc(db, "settings", "cloudinary"));
      if (!cloudSnap.exists() || !(cloudSnap.data() as { cloudName?: string }).cloudName) {
        throw new Error("Payment uploads are temporarily disabled. Please contact support.");
      }
      const upload = await uploadToCloudinary(file);

      await addDoc(collection(db, "plan_orders"), {
        uid: userData.numericUid || "",
        firebaseUid: userData.uid,
        name: userData.displayName || name,
        email: userData.email,
        plan,
        amount: pricing.finalPkr,
        paymentMethod: "easypaisa",
        easypaisaName: name.trim(),
        easypaisaNumber: number.trim(),
        screenshotUrl: upload.secure_url,
        status: "pending",
        createdAt: serverTimestamp(),
      });

      setSubmitted(true);

      // Auto inbox message after 5s
      setTimeout(async () => {
        try {
          await addDoc(collection(db, "admin_messages"), {
            user_uid: userData.numericUid || "",
            message: `Dear ${userData.displayName || name},\n\nYour application has been successfully submitted.\nOur team will verify your payment and activate your plan within 6–24 hours.`,
            is_seen: false,
            verify_enabled: false,
            credits: 0,
            timestamp: serverTimestamp(),
          });
        } catch {}
      }, 5000);

      // Auto close success modal after 3s
      setTimeout(() => navigate("/dashboard"), 3000);
    } catch (e: any) {
      toast.error(e.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="fixed inset-0 z-[9999] bg-black flex items-center justify-center px-4">
        <div className="text-center animate-fade-in max-w-md">
          <CheckCircle2 className="w-20 h-20 text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-3">
            Your Application Successfully Submitted ✅
          </h1>
          <p className="text-white/60 text-sm">
            Our team will verify your payment.
            <br />
            Your plan will be activated within 6–24 hours.
          </p>
        </div>
      </div>
    );
  }

  // Region selection modal
  if (region === "none") {
    return (
      <div className="min-h-screen bg-[#0f172a] text-white flex items-center justify-center px-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white/5 border border-white/10 text-center">
          <h1 className="text-2xl font-bold mb-2">Select Your Region</h1>
          <p className="text-white/50 text-sm mb-8">Choose your country to see payment options</p>
          <div className="space-y-3">
            <button
              onClick={() => setRegion("pk")}
              className="w-full py-4 rounded-2xl font-bold text-white text-lg transition hover:scale-[1.02]"
              style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}
            >
              🇵🇰 Pakistani User
            </button>
            <button
              onClick={() => setRegion("intl")}
              className="w-full py-4 rounded-2xl font-bold text-white text-lg bg-white/10 hover:bg-white/15 transition"
            >
              🌍 Other Country
            </button>
            <button
              onClick={() => navigate("/pricing")}
              className="text-xs text-white/40 mt-4 inline-flex items-center gap-1 hover:text-white/70"
            >
              <ArrowLeft className="w-3 h-3" /> Back to Plans
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (region === "intl") {
    return (
      <div className="min-h-screen bg-[#0f172a] text-white flex items-center justify-center px-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white/5 border border-white/10 text-center">
          <h1 className="text-2xl font-bold mb-3">International Payment Gateway</h1>
          <p className="text-green-400 font-semibold mb-6">Coming Soon</p>
          <p className="text-white/50 text-sm mb-6">
            We are working on bringing global payment methods. Please check back soon.
          </p>
          <button
            onClick={() => setRegion("none")}
            className="px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm"
          >
            ← Choose Different Region
          </button>
        </div>
      </div>
    );
  }

  // Pakistani flow
  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-8">
      <div className="max-w-lg mx-auto">
        <button
          onClick={() => setRegion("none")}
          className="text-white/50 hover:text-white text-sm mb-4 inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="text-center mb-6 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/30">
          <p className="text-sm text-yellow-200">
            This payment method is only for Pakistani users 🇵🇰
          </p>
        </div>

        {/* EasyPaisa header */}
        <div className="p-6 rounded-3xl bg-white/5 border border-white/10 mb-5">
          <div className="flex items-center justify-center mb-4">
            <img
              src={easypaisaLogo}
              alt="EasyPaisa"
              className="h-14 rounded-lg"
            />
          </div>

          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-white/5 flex items-center justify-between">
              <div>
                <p className="text-xs text-white/40 mb-0.5">Receiver Name</p>
                <p className="text-sm font-semibold">{receiver.name || "—"}</p>
              </div>
              {receiver.name && (
                <button
                  onClick={() => copy(receiver.name, "Name")}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/15"
                >
                  <Copy className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="p-3 rounded-xl bg-white/5 flex items-center justify-between">
              <div>
                <p className="text-xs text-white/40 mb-0.5">Number</p>
                <p className="text-sm font-mono font-semibold">{receiver.number || "—"}</p>
              </div>
              {receiver.number && (
                <button
                  onClick={() => copy(receiver.number, "Number")}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/15"
                >
                  <Copy className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Pricing */}
        <div className="p-6 rounded-3xl bg-white/5 border border-white/10 mb-5">
          <p className="text-sm text-white/50 mb-2">{plan} Plan</p>
          <div className="flex items-baseline gap-3">
            {pricing.specialNote && (
              <span className="text-xl text-white/30 line-through">{pricing.pkr} PKR</span>
            )}
            <span className="text-4xl font-bold text-green-400">{pricing.finalPkr} PKR</span>
          </div>
          <p className="text-xs text-white/40 mt-1">${pricing.usd} USD · 1 USD = {USD_TO_PKR} PKR</p>
          {pricing.specialNote && (
            <p className="mt-3 text-sm text-green-300 font-semibold">{pricing.specialNote}</p>
          )}
        </div>

        {/* Form */}
        <div className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-4 mb-5">
          <div>
            <label className="text-xs text-white/50 mb-1 block">Your Full Name (EasyPaisa)</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name on your EasyPaisa account"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-white/50 mb-1 block">Your EasyPaisa Number</label>
            <input
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              placeholder="03XXXXXXXXX"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none font-mono"
            />
          </div>
        </div>

        {/* Screenshot upload */}
        <div className="mb-5">
          <label className="text-xs text-white/50 mb-2 block font-medium">
            Send Payment Screenshot
          </label>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative cursor-pointer rounded-2xl border-2 border-dashed transition-all ${
              dragOver
                ? "border-green-500 bg-green-500/10"
                : "border-white/15 bg-white/5 hover:border-white/30"
            } p-6 text-center`}
          >
            {filePreview ? (
              <div className="relative">
                <img
                  src={filePreview}
                  alt="Preview"
                  className="max-h-64 mx-auto rounded-xl"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setFilePreview(null);
                  }}
                  className="absolute top-2 right-2 bg-black/60 rounded-full p-1.5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <Upload className="w-10 h-10 text-white/40 mx-auto mb-3" />
                <p className="text-sm font-semibold text-white mb-1">
                  Send Payment Screenshot
                </p>
                <p className="text-xs text-white/40">
                  Drag &amp; drop or click to upload (max 8 MB)
                </p>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </div>
        </div>

        <button
          onClick={submit}
          disabled={submitting}
          className="w-full py-4 rounded-2xl font-bold text-white text-base transition hover:scale-[1.01] disabled:opacity-50 flex items-center justify-center gap-2"
          style={{
            background: "linear-gradient(135deg, #22c55e, #16a34a)",
            boxShadow: "0 10px 30px rgba(22,163,74,0.3)",
          }}
        >
          {submitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" /> Submitting...
            </>
          ) : (
            "Send Now"
          )}
        </button>
      </div>
    </div>
  );
};

export default BuyPlan;
