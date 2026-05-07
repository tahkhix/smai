import React, { useState, useCallback, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { uploadToR2 } from "@/lib/worker";
import { doc, setDoc, updateDoc, increment, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import OrbitalLoader from "@/components/OrbitalLoader";
import QRCodeCard from "@/components/QRCodeCard";
import { toast } from "sonner";
import { Upload, X, Copy, Eye, Check, AlertTriangle, Loader2, Lock, Sparkles, ChevronLeft } from "lucide-react";
import UpgradeRequiredModal from "@/components/UpgradeRequiredModal";
import { useFreePlan, useElitePlan } from "@/hooks/useFreePlan";
import { draftStore } from "@/lib/draftStore";

function generateShortCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return `SG-${code}`;
}

interface ImageUploadState {
  file: File;
  status: "uploading" | "success" | "failed";
  key: string;
  retries: number;
  preview: string;
}

async function compressImage(file: File, maxWidth = 1920, quality = 0.8): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      let w = img.width, h = img.height;
      if (w > maxWidth) { h = (h * maxWidth) / w; w = maxWidth; }
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob((blob) => {
        if (blob && blob.size < file.size) {
          resolve(new File([blob], file.name, { type: "image/jpeg" }));
        } else {
          resolve(file);
        }
      }, "image/jpeg", quality);
    };
    img.onerror = () => resolve(file);
    img.src = url;
  });
}

const MAX_RETRIES = 3;

const CreateVault: React.FC = () => {
  const { userData } = useAuth();
  const isFree = useFreePlan();
  const isElite = useElitePlan();
  const navigate = useNavigate();
  
  // States
  const [images, setImages] = useState<ImageUploadState[]>([]);
  const [showAllPreviews, setShowAllPreviews] = useState(false);
  const [pin, setPin] = useState("");
  const [viewLimit, setViewLimit] = useState(5);
  const [neverViewLimit, setNeverViewLimit] = useState(false);
  const [selfDestruct, setSelfDestruct] = useState(false);
  const [downloadAllowed, setDownloadAllowed] = useState(true);
  const [neverExpire, setNeverExpire] = useState(false);
  const [expiryValue, setExpiryValue] = useState(24);
  const [expiryUnit, setExpiryUnit] = useState<"minutes" | "hours" | "days">("hours");
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [reminderText, setReminderText] = useState("Scan this to unlock your private vault photos");
  const [creating, setCreating] = useState(false);
  const [createdVaultId, setCreatedVaultId] = useState<string | null>(null);
  const [createdReminderText, setCreatedReminderText] = useState("");
  const [createdShortCode, setCreatedShortCode] = useState<string | undefined>(undefined);

  const reservedRef = useRef(0);

  if (!userData) return <OrbitalLoader />;

  // Credit Logic
  const totalCredits = userData.credits || 0;
  const liveReserved = userData.reservedCredits || 0;
  const availableCredits = Math.max(0, totalCredits - liveReserved + reservedRef.current);

  const reserveCredits = async (n: number) => {
    if (n <= 0) return;
    reservedRef.current += n;
    try {
      await updateDoc(doc(db, "users", userData.uid), { reservedCredits: increment(n) });
    } catch {
      reservedRef.current -= n;
    }
  };

  const releaseCredits = async (n: number) => {
    if (n <= 0) return;
    const delta = Math.min(n, reservedRef.current);
    reservedRef.current -= delta;
    try {
      await updateDoc(doc(db, "users", userData.uid), { reservedCredits: increment(-delta) });
    } catch {}
  };

  useEffect(() => {
    return () => {
      if (reservedRef.current > 0) {
        updateDoc(doc(db, "users", userData.uid), { reservedCredits: increment(-reservedRef.current) });
      }
    };
  }, [userData.uid]);

  const uploadSingleImage = async (img: ImageUploadState, idx: number, vaultId: string): Promise<ImageUploadState> => {
    const key = `vaults/${vaultId}/${Date.now()}-${Math.random().toString(36).slice(2)}-${img.file.name}`;
    let compressed: File;
    try { compressed = await compressImage(img.file); } catch { compressed = img.file; }

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        await uploadToR2(compressed, key);
        return { ...img, status: "success", key };
      } catch {
        if (attempt === MAX_RETRIES) return { ...img, status: "failed", key, retries: attempt };
      }
    }
    return { ...img, status: "failed", key, retries: MAX_RETRIES };
  };

  const handleFilesSelect = (selectedFiles: File[]) => {
    // 2,000 photos limit check
    const limitedSelection = selectedFiles.slice(0, 2000);
    const maxSelectable = availableCredits;

    if (limitedSelection.length + images.length > maxSelectable) {
      toast.error(`Credit limit reached. Max ${maxSelectable} photos.`);
      return;
    }

    reserveCredits(limitedSelection.length);

    const newImages: ImageUploadState[] = limitedSelection.map((f) => ({
      file: f,
      status: "uploading" as const,
      key: "",
      retries: 0,
      preview: URL.createObjectURL(f),
    }));

    const startIndex = images.length;
    setImages((prev) => [...prev, ...newImages]);

    const vaultId = sessionStorage.getItem("_pendingVaultId") || crypto.randomUUID().slice(0, 12);
    sessionStorage.setItem("_pendingVaultId", vaultId);

    newImages.forEach((img, i) => {
      const globalIdx = startIndex + i;
      uploadSingleImage(img, globalIdx, vaultId).then((result) => {
        setImages((prev) => prev.map((p, j) => j === globalIdx ? result : p));
        if (result.status === "failed") releaseCredits(1);
      });
    });
  };

  const removeImage = (idx: number) => {
    setImages((prev) => {
      const removed = prev[idx];
      if (removed && removed.status !== "failed") releaseCredits(1);
      const newImages = prev.filter((_, i) => i !== idx);
      if (newImages.length <= 3) setShowAllPreviews(false);
      return newImages;
    });
  };

  const allUploaded = images.length > 0 && images.every((i) => i.status === "success");
  const hasFailed = images.some((i) => i.status === "failed");
  const uploading = images.some((i) => i.status === "uploading");
  const requiredCredits = images.filter((i) => i.status === "success").length;
  const hasEnoughCredits = totalCredits >= requiredCredits;

  const handleCreate = async () => {
    if (!pin || !/^\d{4,8}$/.test(pin)) return toast.error("PIN must be 4-8 digits");
    if (!allUploaded) return toast.error("Wait for uploads to finish");
    
    setCreating(true);
    try {
      const vaultId = sessionStorage.getItem("_pendingVaultId") || crypto.randomUUID().slice(0, 12);
      const shortCode = generateShortCode();
      const fileKeys = images.filter((i) => i.status === "success").map((i) => i.key);

      const effectiveViewLimit = isFree ? 5 : isElite && neverViewLimit ? 999999 : viewLimit;
      const expiryMs = isFree ? 86400000 : neverExpire ? null : (expiryUnit === 'days' ? expiryValue * 86400000 : expiryUnit === 'hours' ? expiryValue * 3600000 : expiryValue * 60000);
      const expiry = expiryMs ? new Date(Date.now() + expiryMs) : null;

      await setDoc(doc(db, "vaults", vaultId), {
        ownerId: userData.uid,
        pin: String(pin),
        fileKeys,
        viewLimit: effectiveViewLimit,
        unlimitedViews: isElite && neverViewLimit,
        viewCount: 0,
        selfDestruct,
        downloadAllowed,
        reminderText: reminderText.trim() || "Scan this to unlock your private vault photos",
        status: "active",
        shortCode,
        expiry,
        createdAt: serverTimestamp(),
      });

      const releaseAmt = reservedRef.current;
      reservedRef.current = 0;
      await updateDoc(doc(db, "users", userData.uid), {
        credits: increment(-requiredCredits),
        reservedCredits: increment(-releaseAmt),
        vaultsCreated: increment(1),
      });

      sessionStorage.removeItem("_pendingVaultId");
      setCreatedReminderText(reminderText);
      setCreatedShortCode(shortCode);
      setCreatedVaultId(vaultId);
      toast.success("Vault created!");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  if (createdVaultId) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center px-4">
        <h2 className="text-2xl font-bold text-white mb-2">Vault Created! 🎉</h2>
        <QRCodeCard vaultId={createdVaultId} reminderText={createdReminderText} shortCode={createdShortCode} />
        <div className="flex gap-3 mt-6">
          <button onClick={() => navigate(`/v/${createdVaultId}`)} className="px-6 py-3 rounded-xl font-semibold text-white bg-green-600 hover:bg-green-500">View Vault</button>
          <button onClick={() => { navigator.clipboard.writeText(`https://secretgpv.vercel.app/v/${createdVaultId}`); toast.success("Copied!"); }} className="px-6 py-3 rounded-xl font-semibold text-white bg-white/10">Copy URL</button>
        </div>
        <button onClick={() => navigate("/dashboard")} className="mt-4 text-white/50 text-sm">Back to Dashboard</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-8 pb-32">
      <div className="max-w-lg mx-auto">
        <button onClick={() => navigate("/dashboard")} className="text-white/50 hover:text-white text-sm mb-6 flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> Dashboard
        </button>
        
        <h1 className="text-2xl font-bold mb-6">New Vault</h1>

        {/* Upload Section */}
        <div className="mb-8">
          <label className="block text-sm font-medium mb-3">Photos</label>
          <label className={`flex flex-col items-center gap-2 p-10 rounded-3xl border-2 border-dashed transition-all
            ${availableCredits <= 0 ? "border-red-500/20 bg-red-500/5 cursor-not-allowed opacity-50" : "border-white/10 bg-white/[0.02] hover:border-green-500/50 cursor-pointer"}`}>
            <Upload className={`w-10 h-10 ${availableCredits <= 0 ? "text-red-400" : "text-white/20"}`} />
            <span className="text-sm text-white/40 text-center">
              {availableCredits <= 0 ? "No credits left" : "Click to select photos"}
              <br/><span className="text-[10px] opacity-50">Max 2,000 photos per vault</span>
            </span>
            <input type="file" multiple accept="image/*" className="hidden" 
                   disabled={availableCredits <= 0}
                   onChange={(e) => handleFilesSelect(Array.from(e.target.files || []))} />
          </label>

          {images.length > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                 <span className="text-[11px] text-white/40">{images.length} photos selected</span>
                 {uploading && <Loader2 className="w-3 h-3 animate-spin text-green-400" />}
              </div>

              {showAllPreviews ? (
                <div className="animate-fade-in">
                  <button onClick={() => setShowAllPreviews(false)} className="flex items-center gap-1 text-xs text-green-400 mb-3 hover:underline">
                    <ChevronLeft className="w-3 h-3" /> Back to preview
                  </button>
                  <div className="grid grid-cols-4 gap-2 max-h-[400px] overflow-y-auto pr-1">
                    {images.map((img, i) => (
                      <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-white/5">
                        <img src={img.preview} alt="" className="w-full h-full object-cover" />
                        <button onClick={() => removeImage(i)} className="absolute top-1 left-1 bg-black/60 rounded-full p-1"><X className="w-2.5 h-2.5" /></button>
                        {img.status === "uploading" && <div className="absolute inset-0 bg-black/40 flex items-center justify-center"><Loader2 className="w-4 h-4 animate-spin" /></div>}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {images.slice(0, 3).map((img, i) => (
                    <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-white/5">
                      <img src={img.preview} alt="" className="w-full h-full object-cover" />
                      <button onClick={() => removeImage(i)} className="absolute top-1 left-1 bg-black/60 rounded-full p-1"><X className="w-2.5 h-2.5" /></button>
                    </div>
                  ))}
                  {images.length > 3 && (
                    <div onClick={() => setShowAllPreviews(true)} className="relative aspect-square rounded-xl overflow-hidden cursor-pointer group">
                      <img src={images[3].preview} alt="" className="w-full h-full object-cover blur-[2px]" />
                      <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center group-hover:bg-black/60 transition">
                        <span className="text-white font-bold">+{images.length - 3}</span>
                        <span className="text-[10px] text-white/50">More</span>
                      </div>
                    </div>
                  )}
                  {images.length === 4 && (
                    <div className="relative aspect-square rounded-xl overflow-hidden bg-white/5">
                      <img src={images[3].preview} alt="" className="w-full h-full object-cover" />
                      <button onClick={() => removeImage(3)} className="absolute top-1 left-1 bg-black/60 rounded-full p-1"><X className="w-2.5 h-2.5" /></button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* PIN Section */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">Set Vault PIN</label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
              placeholder="4-8 digits"
              className="w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-11 pr-4 py-3.5 outline-none focus:border-green-500/50 tracking-widest"
            />
          </div>
        </div>

        {/* Elite Options */}
        {isElite && (
          <div className="mb-6 p-4 rounded-2xl bg-yellow-500/5 border border-yellow-500/10 flex items-center gap-3">
             <input type="checkbox" checked={neverViewLimit} onChange={(e) => setNeverViewLimit(e.target.checked)} className="accent-yellow-500 w-4 h-4" />
             <label className="text-sm text-yellow-200/80 flex items-center gap-2">Unlimited Views <Sparkles className="w-3 h-3" /></label>
          </div>
        )}

        {/* View Limit */}
        {!neverViewLimit && (
          <div className={`mb-6 p-4 rounded-2xl bg-white/[0.02] border border-white/5 ${isFree ? "opacity-50" : ""}`}>
             <div className="flex justify-between mb-3">
                <label className="text-sm font-medium">View Limit</label>
                <span className="text-xs text-green-400 font-bold">{isFree ? 5 : viewLimit}</span>
             </div>
             <input type="range" min="1" max="30000" disabled={isFree} value={isFree ? 5 : viewLimit} 
                    onChange={(e) => setViewLimit(Number(e.target.value))} className="w-full accent-green-500" />
          </div>
        )}

        {/* Toggles */}
        <div className="space-y-3 mb-8">
           <div className="flex items-center gap-3 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
              <input type="checkbox" checked={selfDestruct} onChange={(e) => setSelfDestruct(e.target.checked)} className="accent-green-500 w-4 h-4" />
              <label className="text-sm text-white/60">Self-destruct after limit</label>
           </div>
           <div className="flex items-center gap-3 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
              <input type="checkbox" checked={downloadAllowed} onChange={(e) => setDownloadAllowed(e.target.checked)} className="accent-green-500 w-4 h-4" />
              <label className="text-sm text-white/60">Allow photo downloads</label>
           </div>
        </div>

        {/* Action Button */}
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-[#0f172a] via-[#0f172a] to-transparent">
          <div className="max-w-lg mx-auto">
            <button
              onClick={handleCreate}
              disabled={!allUploaded || images.length === 0 || creating}
              className="w-full py-4 rounded-2xl font-bold text-white transition-all active:scale-95 disabled:opacity-50 disabled:grayscale"
              style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", boxShadow: "0 10px 40px -10px rgba(22,163,74,0.5)" }}
            >
              {creating ? "Creating..." : `Create Vault (${requiredCredits} Credits)`}
            </button>
            <p className="text-center text-[10px] text-white/30 mt-3">
              Available: {availableCredits} / {totalCredits} Credits
              {liveReserved > 0 && <span className="text-yellow-500/50"> • {liveReserved} reserved</span>}
            </p>
          </div>
        </div>
      </div>
      <UpgradeRequiredModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
    </div>
  );
};

export default CreateVault;
