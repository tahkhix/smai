import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { verifyVault } from "@/lib/worker";
import { useAuth } from "@/contexts/AuthContext";
import OrbitalLoader from "@/components/OrbitalLoader";
import { toast } from "sonner";
import { X, Download, Home, LayoutDashboard, Loader2, CheckSquare, Check, Archive } from "lucide-react";
import logoSrc from "@/assets/logo.png";
import { motion, AnimatePresence, useAnimation } from "framer-motion";
import JSZip from "jszip";

interface VaultData {
  images: string[];
  downloadAllowed?: boolean;
}

const ViewVault: React.FC = () => {
  const { vaultId } = useParams<{ vaultId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const controls = useAnimation();
  
  const [pin, setPin] = useState("");
  const [vaultData, setVaultData] = useState<VaultData | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [scale, setScale] = useState(1);
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  
  const lastTap = useRef<number>(0);
  const pinInputRef = useRef<HTMLInputElement>(null);

  // Body Scroll Lock & Reset Fix
  useEffect(() => {
    if (viewerOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
      document.documentElement.style.overflow = 'auto';
      setScale(1);
      controls.start({ x: 0, y: 0, scale: 1 });
    }
  }, [viewerOpen, controls]);

  const handleVerify = async () => {
    if (!pin || !vaultId) return toast.error("Enter a valid PIN");
    setVerifying(true);
    try {
      const res = await verifyVault(vaultId, pin);
      if (res.blocked) { setStatusMessage(res.reason || "Access denied"); return; }
      setVaultData({ images: res.images || [], downloadAllowed: res.downloadAllowed !== false });
      setUnlocked(true);
    } catch (err: any) {
      setStatusMessage(err.message || "Verification failed");
    } finally { setVerifying(false); }
  };

  const downloadAsZip = async (indicesToDownload?: number[]) => {
    if (!vaultData) return;
    setZipping(true);
    const zip = new JSZip();
    const toastId = toast.loading("Preparing secure archive...");
    try {
      const targetIndices = indicesToDownload || vaultData.images.map((_, i) => i);
      const downloadPromises = targetIndices.map(async (idx, i) => {
        const response = await fetch(vaultData.images[idx], { mode: "cors" });
        const blob = await response.blob();
        zip.file(`SecretGPV_${i + 1}.jpg`, blob);
      });
      await Promise.all(downloadPromises);
      const content = await zip.generateAsync({ type: "blob" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(content);
      link.download = `Vault_Backup_${vaultId?.slice(0, 4)}.zip`;
      link.click();
      toast.success("ZIP Downloaded!", { id: toastId });
      setIsSelectMode(false);
      setSelectedIndices(new Set());
    } catch { toast.error("ZIP creation failed", { id: toastId }); }
    finally { setZipping(false); }
  };

  const handleDoubleTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      if (scale !== 1) {
        setScale(1);
        controls.start({ x: 0, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 30 } });
      } else {
        setScale(2.5);
      }
    }
    lastTap.current = now;
  };

  const paginate = (newDirection: number) => {
    if (scale > 1) return;
    setDirection(newDirection);
    setScale(1);
    controls.set({ x: 0, y: 0, scale: 1 });
    setViewerIndex((prev) => (prev + newDirection + vaultData!.images.length) % vaultData!.images.length);
  };

  if (verifying) return <OrbitalLoader text="Authenticating..." />;

  if (unlocked && vaultData) {
    return (
      <div className="min-h-screen bg-[#020617] text-white">
        <div className="max-w-5xl mx-auto px-4 py-8">
          
          {/* Header */}
          <div className="flex justify-between items-center mb-8 sticky top-0 z-40 bg-[#020617]/80 backdrop-blur-xl py-4 border-b border-white/5">
            <div className="flex items-center gap-2">
              <Archive size={16} className="text-emerald-500" />
              <h1 className="text-[10px] font-black tracking-widest uppercase opacity-60">Secure Archive</h1>
            </div>
            <div className="flex gap-2">
              <button disabled={zipping} onClick={() => downloadAsZip()} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-[9px] font-black hover:bg-emerald-500 transition-all">
                {zipping ? <Loader2 className="animate-spin" size={12}/> : <Download size={12}/>} ZIP ALL
              </button>
              <button onClick={() => { setIsSelectMode(!isSelectMode); setSelectedIndices(new Set()); }} className={`px-4 py-2 rounded-xl text-[9px] font-black border transition-all ${isSelectMode ? 'bg-emerald-500 border-emerald-400' : 'bg-white/5 border-white/10 opacity-60'}`}>
                {isSelectMode ? 'CANCEL' : 'SELECT'}
              </button>
            </div>
          </div>

          {/* Grid */}
          <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.03 } } }} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {vaultData.images.map((src, i) => (
              <motion.div key={`${src}-${i}`} variants={{ hidden: { opacity: 0, scale: 0.9 }, show: { opacity: 1, scale: 1 } }} className="aspect-square rounded-[1.8rem] overflow-hidden bg-white/5 border border-white/5 relative shadow-2xl">
                {isSelectMode && (
                  <div className="absolute inset-0 z-30 cursor-pointer p-3" onClick={() => {
                    const next = new Set(selectedIndices);
                    next.has(i) ? next.delete(i) : next.add(i);
                    setSelectedIndices(next);
                  }}>
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${selectedIndices.has(i) ? 'bg-emerald-500 border-emerald-400' : 'bg-black/40 border-white/20'}`}>
                      {selectedIndices.has(i) && <Check size={12} strokeWidth={4} />}
                    </div>
                  </div>
                )}
                <div className="w-full h-full cursor-pointer" onClick={() => !isSelectMode && (setViewerIndex(i), setViewerOpen(true))}>
                  <img src={src} className="w-full h-full object-cover" crossOrigin="anonymous" loading="lazy" />
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Selection Bar */}
        <AnimatePresence>
          {isSelectMode && selectedIndices.size > 0 && (
            <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm bg-emerald-500 p-4 rounded-[2rem] flex justify-between items-center shadow-2xl">
              <span className="text-white font-black text-[10px] ml-4 uppercase tracking-tighter">{selectedIndices.size} Selected</span>
              <button onClick={() => downloadAsZip(Array.from(selectedIndices))} className="bg-black text-white px-8 py-3 rounded-2xl font-black text-[9px] tracking-widest uppercase active:scale-95 transition-all">Get ZIP</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Premium Viewer */}
        <AnimatePresence>
          {viewerOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center touch-none overflow-hidden">
              <div className="absolute top-0 w-full p-6 flex justify-between items-center z-[110] bg-gradient-to-b from-black/80 to-transparent">
                <span className="text-[10px] font-black opacity-40 tracking-widest uppercase">{viewerIndex + 1} / {vaultData.images.length}</span>
                <button onClick={() => setViewerOpen(false)} className="p-3 bg-white/10 rounded-full active:scale-90 transition-transform"><X size={20}/></button>
              </div>

              <div className="w-full h-full flex items-center justify-center overflow-hidden" onClick={handleDoubleTap}>
                <motion.div
                  drag={scale > 1}
                  dragConstraints={scale > 1 ? { left: -300, right: 300, top: -300, bottom: 300 } : { left: 0, right: 0 }}
                  animate={controls}
                  onDragEnd={(_, info) => {
                    if (scale === 1) {
                      if (info.offset.x < -70) paginate(1);
                      else if (info.offset.x > 70) paginate(-1);
                    }
                  }}
                  className="w-full h-full flex items-center justify-center"
                >
                  <motion.img
                    src={vaultData.images[viewerIndex]}
                    animate={{ scale: scale }}
                    transition={{ type: "spring", stiffness: 250, damping: 25 }}
                    className="max-w-full max-h-screen object-contain pointer-events-none"
                    crossOrigin="anonymous"
                    draggable={false}
                  />
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Premium PIN Page
  return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/5 blur-[120px] rounded-full" />
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-full max-w-sm p-10 rounded-[3.5rem] bg-white/[0.02] border border-white/10 backdrop-blur-3xl text-center shadow-2xl relative z-10">
        <div className="mb-10"><img src={logoSrc} className="w-20 h-20 mx-auto drop-shadow-2xl" /></div>
        <h2 className="text-3xl font-black mb-1 text-white tracking-tight">PROTECTED</h2>
        <p className="text-[9px] opacity-30 mb-10 uppercase tracking-[0.4em] font-bold">Encrypted Connection Active</p>
        <input
          ref={pinInputRef} type="password" inputMode="numeric" value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
          className="w-full bg-black/40 border border-white/10 rounded-2xl py-5 text-center text-3xl tracking-[0.5em] font-black outline-none focus:border-emerald-500/50 transition-all text-emerald-500 mb-8"
          placeholder="••••" autoFocus
        />
        <button onClick={handleVerify} className="w-full py-5 rounded-2xl font-black text-[10px] tracking-[0.2em] uppercase text-black bg-emerald-500 shadow-xl shadow-emerald-500/20 active:scale-95 transition-all">Unlock Vault</button>
      </motion.div>
    </div>
  );
};

export default ViewVault;
    
