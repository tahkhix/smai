import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { verifyVault } from "@/lib/worker";
import { useAuth } from "@/contexts/AuthContext";
import OrbitalLoader from "@/components/OrbitalLoader";
import { toast } from "sonner";
import { X, Download, Archive, Loader2, Check } from "lucide-react";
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

  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [scale, setScale] = useState(1);
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  
  const lastTap = useRef<number>(0);
  const pinInputRef = useRef<HTMLInputElement>(null);

  // Scroll Lock & Reset Position on Close
  useEffect(() => {
    if (viewerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
      resetImageState();
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [viewerOpen]);

  const resetImageState = () => {
    setScale(1);
    controls.start({ x: 0, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 30 } });
  };

  const handleVerify = async () => {
    if (!pin || !vaultId) return toast.error("Enter a valid PIN");
    setVerifying(true);
    try {
      const res = await verifyVault(vaultId, pin);
      if (res.blocked) return;
      setVaultData({ images: res.images || [], downloadAllowed: res.downloadAllowed !== false });
      setUnlocked(true);
    } catch (err: any) {
      toast.error("Verification failed");
    } finally { setVerifying(false); }
  };

  const downloadAsZip = async (indicesToDownload?: number[]) => {
    if (!vaultData) return;
    setZipping(true);
    const zip = new JSZip();
    const toastId = toast.loading("Creating secure ZIP...");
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
      link.download = `Vault_${vaultId?.slice(0, 4)}.zip`;
      link.click();
      toast.success("ZIP Downloaded!", { id: toastId });
      setIsSelectMode(false);
      setSelectedIndices(new Set());
    } catch { toast.error("Failed to create ZIP", { id: toastId }); }
    finally { setZipping(false); }
  };

  // FIXED: Resetting position on double tap
  const handleDoubleTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      if (scale !== 1) {
        resetImageState();
      } else {
        setScale(2.5);
        controls.start({ scale: 2.5 });
      }
    }
    lastTap.current = now;
  };

  const paginate = (newDirection: number) => {
    const newIndex = viewerIndex + newDirection;
    if (newIndex >= 0 && newIndex < (vaultData?.images.length || 0)) {
      setViewerIndex(newIndex);
      resetImageState(); // Nayi image par position reset karein
    }
  };

  if (verifying) return <OrbitalLoader text="Authenticating..." />;

  if (unlocked && vaultData) {
    return (
      <div className="min-h-screen bg-[#020617] text-white overflow-x-hidden">
        <div className="max-w-5xl mx-auto px-4 py-8">
          
          {/* Header */}
          <div className="flex justify-between items-center mb-8 sticky top-0 z-40 bg-[#020617]/90 backdrop-blur-md py-4 border-b border-white/5">
            <div className="flex items-center gap-2">
              <Archive size={16} className="text-emerald-500" />
              <h1 className="text-[10px] font-black tracking-widest uppercase opacity-60">Vault Content</h1>
            </div>
            <div className="flex gap-2">
              <button disabled={zipping} onClick={() => downloadAsZip()} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-[9px] font-black transition-all">
                {zipping ? <Loader2 className="animate-spin" size={12}/> : <Download size={12}/>} ZIP ALL
              </button>
              <button onClick={() => { setIsSelectMode(!isSelectMode); setSelectedIndices(new Set()); }} className={`px-4 py-2 rounded-xl text-[9px] font-black border transition-all ${isSelectMode ? 'bg-emerald-500 border-emerald-400' : 'bg-white/5 border-white/10'}`}>
                {isSelectMode ? 'CANCEL' : 'SELECT'}
              </button>
            </div>
          </div>

          {/* Grid View */}
          <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.03 } } }} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 pb-20">
            {vaultData.images.map((src, i) => (
              <motion.div key={`${src}-${i}`} variants={{ hidden: { opacity: 0, scale: 0.95 }, show: { opacity: 1, scale: 1 } }} className="aspect-square rounded-[1.5rem] overflow-hidden bg-white/5 border border-white/5 relative">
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

        {/* Selection Action Bar */}
        <AnimatePresence>
          {isSelectMode && selectedIndices.size > 0 && (
            <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm bg-emerald-500 p-4 rounded-[2rem] flex justify-between items-center shadow-2xl">
              <span className="text-white font-black text-[10px] ml-4 uppercase">{selectedIndices.size} Selected</span>
              <button onClick={() => downloadAsZip(Array.from(selectedIndices))} className="bg-black text-white px-8 py-3 rounded-2xl font-black text-[9px] uppercase tracking-widest">Get ZIP</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL VIEWER: Swipe, Smooth Transition, & Fixed Zoom Reset */}
        <AnimatePresence mode="wait">
          {viewerOpen && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              className={`fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center overflow-hidden ${scale > 1 ? 'touch-none' : 'touch-pan-y'}`}
            >
              {/* Top Controls */}
              <div className="absolute top-0 w-full p-6 flex justify-between items-center z-[110] bg-gradient-to-b from-black/80 to-transparent">
                <span className="text-[10px] font-black opacity-40 uppercase tracking-widest">
                  {viewerIndex + 1} / {vaultData.images.length}
                </span>
                <button 
                  onClick={() => setViewerOpen(false)} 
                  className="p-3 bg-white/10 rounded-full active:scale-90 transition-transform"
                >
                  <X size={20}/>
                </button>
              </div>

              {/* Image Container */}
              <div 
                className="w-full h-full flex items-center justify-center overflow-hidden" 
                onClick={handleDoubleTap}
              >
                <motion.div
                  key={viewerIndex}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={controls}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  drag={scale === 1 ? "x" : true}
                  // Isse image zoom hone par screen se bahar bilkul nahi bhagegi reset par
                  dragConstraints={scale === 1 ? { left: 0, right: 0, top: 0, bottom: 0 } : { left: -500, right: 500, top: -500, bottom: 500 }}
                  dragElastic={0.1}
                  onDragEnd={(_, info) => {
                    if (scale === 1) {
                      const threshold = 70;
                      if (info.offset.x < -threshold) paginate(1);
                      else if (info.offset.x > threshold) paginate(-1);
                    }
                  }}
                  className="w-full h-full flex items-center justify-center"
                >
                  <motion.img
                    src={vaultData.images[viewerIndex]}
                    style={{ scale }} // Individual scale for the image
                    className="max-w-full max-h-screen object-contain pointer-events-none select-none"
                    crossOrigin="anonymous"
                  />
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Identity Verification Page (PIN UI)
  return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/5 blur-[120px] rounded-full" />
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-full max-w-sm p-10 rounded-[3rem] bg-white/[0.02] border border-white/10 backdrop-blur-3xl text-center shadow-2xl relative z-10">
        <img src={logoSrc} className="w-20 h-20 mx-auto mb-10 drop-shadow-2xl" />
        <h2 className="text-3xl font-black mb-1 text-white tracking-tight uppercase">SecretGPV</h2>
        <p className="text-[9px] opacity-30 mb-10 tracking-[0.4em] font-bold uppercase">Locked Session</p>
        <input
          ref={pinInputRef} type="password" inputMode="numeric" value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
          className="w-full bg-black/40 border border-white/10 rounded-2xl py-5 text-center text-3xl tracking-[0.5em] font-black outline-none focus:border-emerald-500/50 text-emerald-500 mb-8"
          placeholder="••••" autoFocus
        />
        <button onClick={handleVerify} className="w-full py-5 rounded-2xl font-black text-[10px] tracking-[0.2em] uppercase text-black bg-emerald-500 shadow-xl shadow-emerald-500/20 active:scale-95 transition-all">Unlock Archive</button>
      </motion.div>
    </div>
  );
};

export default ViewVault;
  
