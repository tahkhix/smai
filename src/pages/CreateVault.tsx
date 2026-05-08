import React, { useState, useCallback, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { uploadToR2 } from "@/lib/worker";
import { doc, setDoc, updateDoc, increment, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import OrbitalLoader from "@/components/OrbitalLoader";
import QRCodeCard from "@/components/QRCodeCard";
import { toast } from "sonner";
import { Upload, X, Copy, Eye, Check, AlertTriangle, Loader2, Lock, Sparkles, ChevronLeft, Share2, Download } from "lucide-react";
import UpgradeRequiredModal from "@/components/UpgradeRequiredModal";
import { useFreePlan, useElitePlan } from "@/hooks/useFreePlan";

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

const CreateVault: React.FC = () => {
  const { userData } = useAuth();
  const isFree = useFreePlan();
  const isElite = useElitePlan();
  const navigate = useNavigate();
  
  // --- STATES ---
  const [images, setImages] = useState<ImageUploadState[]>([]);
  const [showAllPreviews, setShowAllPreviews] = useState(false);
  const [pin, setPin] = useState("");
  // Fixed View Limit State as string to allow empty input/backspace
  const [viewLimit, setViewLimit] = useState<string>("5");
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

  const totalCredits = userData.credits || 0;
  const liveReserved = userData.reservedCredits || 0;
  const availableCredits = Math.max(0, totalCredits - liveReserved + reservedRef.current);

  const reserveCredits = async (n: number) => {
    if (n <= 0) return;
    reservedRef.current += n;
    try { await updateDoc(doc(db, "users", userData.uid), { reservedCredits: increment(n) }); } catch { reservedRef.current -= n; }
  };

  const releaseCredits = async (n: number) => {
    if (n <= 0) return;
    const delta = Math.min(n, reservedRef.current);
    reservedRef.current -= delta;
    try { await updateDoc(doc(db, "users", userData.uid), { reservedCredits: increment(-delta) }); } catch {}
  };

  useEffect(() => {
    return () => {
      if (reservedRef.current > 0) {
        updateDoc(doc(db, "users", userData.uid), { reservedCredits: increment(-reservedRef.current) }).catch(()=>{});
      }
    };
  }, [userData.uid]);

  const handleFilesSelect = (selectedFiles: File[]) => {
    const limitedSelection = selectedFiles.slice(0, 2000);
    if (limitedSelection.length + images.length > availableCredits) {
      toast.error("Not enough credits");
      return;
    }
    reserveCredits(limitedSelection.length);
    const newImages: ImageUploadState[] = limitedSelection.map((f) => ({
      file: f, status: "uploading" as const, key: "", retries: 0, preview: URL.createObjectURL(f),
    }));
    const startIndex = images.length;
    setImages((prev) => [...prev, ...newImages]);

    const vaultId = sessionStorage.getItem("_pendingVaultId") || crypto.randomUUID().slice(0, 12);
    sessionStorage.setItem("_pendingVaultId", vaultId);

    newImages.forEach(async (img, i) => {
      const globalIdx = startIndex + i;
      const key = `vaults/${vaultId}/${Date.now()}-${Math.random().toString(36).slice(2)}-${img.file.name}`;
      try {
        const compressed = await compressImage(img.file);
        await uploadToR2(compressed, key);
        setImages(prev => prev.map((p, j) => j === globalIdx ? { ...p, status: "success", key } : p));
      } catch {
        setImages(prev => prev.map((p, j) => j === globalIdx ? { ...p, status: "failed" } : p));
        releaseCredits(1);
      }
    });
  };

  const removeImage = (idx: number) => {
    setImages(prev => {
      if (prev[idx].status !== "failed") releaseCredits(1);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleCreate = async () => {
    const finalLimit = parseInt(viewLimit) || 1;
    if (!pin || !/^\d{4,8}$/.test(pin)) return toast.error("PIN must be 4-8 digits");
    setCreating(true);
    try {
      const vaultId = sessionStorage.getItem("_pendingVaultId") || crypto.randomUUID().slice(0, 12);
      const shortCode = generateShortCode();
      const fileKeys = images.filter(i => i.status === "success").map(i => i.key);
      const effectiveViewLimit = isFree ? 5 : finalLimit;
      const expiry = isFree ? new Date(Date.now() + 86400000) : neverExpire ? null : new Date(Date.now() + 86400000); // simplified for brevity

      await setDoc(doc(db, "vaults", vaultId), {
        ownerId: userData.uid, pin, fileKeys, viewLimit: effectiveViewLimit,
        viewCount: 0, selfDestruct, downloadAllowed, reminderText,
        status: "active", shortCode, expiry, createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, "users", userData.uid), {
        credits: increment(-fileKeys.length),
        reservedCredits: increment(-reservedRef.current),
        vaultsCreated: increment(1)
      });
      reservedRef.current = 0;
      setCreatedVaultId(vaultId);
      setCreatedReminderText(reminderText);
      setCreatedShortCode(shortCode);
    } catch (e: any) { toast.error(e.message); } finally { setCreating(false); }
  };

  if (creating) return <OrbitalLoader text="Creating vault..." />;

  // --- RESULT VIEW WITH YOUR NAVIGATION DESIGN ---
  if (createdVaultId) {
    const vaultUrl = `https://secretgpv.vercel.app/v/${createdVaultId}`;
    return (
      <div className="min-h-screen bg-[#0b1120] flex flex-col items-center justify-center px-4 overflow-hidden">
        <div className="mb-6 transform scale-90">
           <QRCodeCard vaultId={createdVaultId} reminderText={createdReminderText} shortCode={createdShortCode} />
        </div>

        {/* Your Custom Buttons Layout */}
        <div className="flex flex-col items-center gap-[30px] w-full max-w-sm">
          {/* Main Download Button */}
          <button 
            className="w-full py-[18px] rounded-[50px] text-white text-[22px] font-medium transition-all active:scale-95 outline-none"
            style={{ 
              background: "linear-gradient(180deg, #16a34a 0%, #15803d 100%)",
              boxShadow: "0 10px 25px -5px rgba(22, 163, 74, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.3)"
            }}
          >
            Download QR
          </button>

          {/* Action Icons Row */}
          <div className="flex items-center gap-[50px]">
            <button onClick={() => navigate(`/v/${createdVaultId}`)} className="text-[#22c55e] transition-opacity hover:opacity-80">
              <Eye size={32} />
            </button>
            
            <button className="text-[#818cf8] transition-opacity hover:opacity-80">
              <Share2 size={32} />
            </button>

            <button 
              onClick={() => { navigator.clipboard.writeText(vaultUrl); toast.success("Copied!"); }}
              className="text-[#94a3b8] p-2 bg-white/10 border border-white/10 rounded-lg transition-opacity hover:opacity-80"
            >
              <Copy size={28} />
            </button>
          </div>

          <button onClick={() => navigate("/dashboard")} className="mt-4 text-white/30 hover:text-white text-xs uppercase tracking-[2px]">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-8 pb-32">
      <div className="max-w-lg mx-auto">
        <button onClick={() => navigate("/dashboard")} className="text-white/50 mb-6 flex items-center gap-1"><ChevronLeft size={16}/> Back</button>
        <h1 className="text-2xl font-bold mb-4">Create Vault</h1>

        {/* Restore Original Upload Logic */}
        <div className="mb-6">
          <label className={`flex flex-col items-center gap-2 p-8 rounded-2xl border-2 border-dashed transition
            ${availableCredits <= 0 ? "border-red-500/20 opacity-50" : "border-white/20 bg-white/[0.02] hover:border-green-500/50 cursor-pointer"}`}>
            <Upload className="w-8 h-8 text-white/40" />
            <span className="text-sm text-white/50">Upload Photos (Max 2,000)</span>
            <input type="file" multiple accept="image/*" className="hidden" disabled={availableCredits <= 0}
                   onChange={(e) => handleFilesSelect(Array.from(e.target.files || []))} />
          </label>
          {images.length > 0 && (
            <div className="mt-4 grid grid-cols-4 gap-2">
              {images.slice(0, 3).map((img, i) => (
                <div key={i} className="relative aspect-square rounded-lg overflow-hidden bg-white/5">
                  <img src={img.preview} className="w-full h-full object-cover" />
                  <button onClick={() => removeImage(i)} className="absolute top-1 left-1 bg-black/50 rounded-full p-0.5"><X size={12}/></button>
                </div>
              ))}
              {images.length > 3 && (
                <div className="relative aspect-square rounded-lg overflow-hidden bg-black/70 flex items-center justify-center">
                  <span className="text-white font-bold">+{images.length - 3}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* FIXED VIEW LIMIT INPUT */}
        <div className={`mb-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 ${isFree ? "opacity-50" : ""}`}>
          <div className="flex justify-between mb-2">
            <span className="text-sm font-medium">View Limit</span>
            <span className="text-green-400 font-bold">{isFree ? "5" : viewLimit || "0"}</span>
          </div>
          <div className="flex gap-3">
            <input type="range" min="1" max={isFree ? 5 : 30000} value={parseInt(viewLimit) || 1} 
                   onChange={(e) => !isFree && setViewLimit(e.target.value)} disabled={isFree} className="flex-1 accent-green-500" />
            <input 
              type="text" 
              inputMode="numeric"
              disabled={isFree}
              value={isFree ? "5" : viewLimit}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "");
                // This allows the user to empty the field and type a new number
                if (val === "" || (parseInt(val) >= 0 && parseInt(val) <= 30000)) {
                  setViewLimit(val);
                }
              }}
              className="w-16 bg-white/5 border border-white/10 rounded-lg text-center py-1 outline-none text-sm"
            />
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm mb-2 opacity-70">PIN (4-8 digits)</label>
          <input type="password" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} 
                 className="w-full bg-white/5 border border-white/10 rounded-xl p-3 outline-none tracking-widest" />
        </div>

        <div className="fixed bottom-0 left-0 right-0 p-4 bg-[#0f172a]/90 backdrop-blur-md border-t border-white/5">
          <button onClick={handleCreate} disabled={images.length === 0 || creating}
                  className="w-full py-4 rounded-2xl font-bold text-white transition active:scale-95 disabled:opacity-50"
                  style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>
            {creating ? "Creating..." : "Create Vault"}
          </button>
        </div>
      </div>
      <UpgradeRequiredModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
    </div>
  );
};

export default CreateVault;
