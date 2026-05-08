import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { verifyVault } from "@/lib/worker";
import { useAuth } from "@/contexts/AuthContext";
import OrbitalLoader from "@/components/OrbitalLoader";
import { toast } from "sonner";
import { X, Download, Home, LayoutDashboard, Loader2, CheckSquare, Check, Archive } from "lucide-react";
import logoSrc from "@/assets/logo.png";
import { motion, AnimatePresence } from "framer-motion";
import JSZip from "jszip"; // ZIP Library

interface VaultData {
  images: string[];
  downloadAllowed?: boolean;
}

const ViewVault: React.FC = () => {
  const { vaultId } = useParams<{ vaultId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [pin, setPin] = useState("");
  const [vaultData, setVaultData] = useState<VaultData | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [zipping, setZipping] = useState(false); // ZIP loading state
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [scale, setScale] = useState(1);
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  
  const lastTap = useRef<number>(0);
  const pinInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (viewerOpen) document.body.style.overflow = 'hidden';
    else { document.body.style.overflow = 'auto'; setScale(1); }
  }, [viewerOpen]);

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

  // --- ZIP DOWNLOAD FUNCTION ---
  const downloadAsZip = async (indicesToDownload?: number[]) => {
    if (!vaultData) return;
    setZipping(true);
    const zip = new JSZip();
    const toastId = toast.loading("Creating secure ZIP archive...");

    try {
      const targetIndices = indicesToDownload || vaultData.images.map((_, i) => i);
      
      const downloadPromises = targetIndices.map(async (idx, i) => {
        const response = await fetch(vaultData.images[idx], { mode: "cors" });
        const blob = await response.blob();
        zip.file(`photo-${i + 1}.jpg`, blob);
      });

      await Promise.all(downloadPromises);
      const content = await zip.generateAsync({ type: "blob" });
      
      const link = document.createElement("a");
      link.href = URL.createObjectURL(content);
      link.download = `SecretGPV_Vault_${vaultId?.slice(0, 5)}.zip`;
      link.click();
      
      toast.success("ZIP Downloaded successfully!", { id: toastId });
      setIsSelectMode(false);
      setSelectedIndices(new Set());
    } catch (error) {
      toast.error("Failed to create ZIP", { id: toastId });
    } finally {
      setZipping(false);
    }
  };

  const handleDoubleTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) setScale(scale === 1 ? 2.5 : 1);
    lastTap.current = now;
  };

  if (verifying) return <OrbitalLoader text="Decrypting Vault..." />;

  if (unlocked && vaultData) {
    return (
      <div className="min-h-screen bg-[#020617] text-white">
        <div className="max-w-5xl mx-auto px-4 py-8">
          
          {/* Sticky Premium Header */}
          <div className="flex justify-between items-center mb-8 sticky top-0 z-40 bg-[#020617]/80 backdrop-blur-xl py-4 border-b border-white/5">
            <div className="flex items-center gap-2">
              <Archive size={16} className="text-emerald-500" />
              <h1 className="text-xs font-black tracking-[0.2em] uppercase opacity-60">Archive</h1>
            </div>
            <div className="flex gap-2">
              <button 
                disabled={zipping}
                onClick={() => downloadAsZip()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black hover:bg-emerald-500 transition-all disabled:opacity-50"
              >
                {zipping ? <Loader2 className="animate-spin" size={12}/> : <Download size={12}/>} ZIP ALL
              </button>
              <button 
                onClick={() => { setIsSelectMode(!isSelectMode); setSelectedIndices(new Set()); }}
                className={`px-4 py-2 rounded-xl text-[10px] font-black border transition-all ${isSelectMode ? 'bg-emerald-500 border-emerald-400' : 'bg-white/5 border-white/10'}`}
              >
                {isSelectMode ? 'CANCEL' : 'SELECT'}
              </button>
            </div>
          </div>

          {/* Sequential Grid */}
          <motion.div 
            initial="hidden" animate="show"
            variants={{ show: { transition: { staggerChildren: 0.03 } } }}
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
          >
            {vaultData.images.map((src, i) => (
              <motion.div 
                key={`${src}-${i}`}
                variants={{ hidden: { opacity: 0, scale: 0.9 }, show: { opacity: 1, scale: 1 } }}
                className="aspect-square rounded-[1.5rem] overflow-hidden bg-white/5 border border-white/5 relative group"
              >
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

        {/* --- SELECT ACTION BAR --- */}
        <AnimatePresence>
          {isSelectMode && selectedIndices.size > 0 && (
            <motion.div 
              initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }}
              className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm bg-emerald-500 p-4 rounded-3xl flex justify-between items-center shadow-2xl shadow-emerald-500/20"
            >
              <span className="text-white font-black text-xs ml-2 uppercase tracking-tighter">{selectedIndices.size} Items</span>
              <button 
                onClick={() => downloadAsZip(Array.from(selectedIndices))}
                className="bg-black text-white px-6 py-2 rounded-2xl font-black text-[10px] tracking-widest uppercase active:scale-95 transition-all"
              >
                Get ZIP
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* --- VIEWER (Pinch/Pan/DoubleTap) --- */}
        <AnimatePresence>
          {viewerOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center touch-none overflow-hidden">
              <div className="absolute top-0 w-full p-6 flex justify-between items-center z-[110]">
                <span className="text-[10px] font-black opacity-40 tracking-widest uppercase">{viewerIndex + 1} / {vaultData.images.length}</span>
                <button onClick={() => setViewerOpen(false)} className="p-3 bg-white/10 rounded-full"><X size={20}/></button>
              </div>
              <div className="w-full h-full flex items-center justify-center" onClick={handleDoubleTap}>
                <motion.img
                  drag={scale > 1}
                  dragConstraints={false}
                  animate={{ scale: scale }}
                  src={vaultData.images[viewerIndex]}
                  className="max-w-full max-h-screen object-contain"
                  crossOrigin="anonymous"
                  draggable={false}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // --- PREMIUM STYLISH PIN INPUT ---
  return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#10b98110,transparent_50%)]" />
      
      <motion.div 
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-sm p-10 rounded-[3rem] bg-white/[0.02] border border-white/10 backdrop-blur-3xl text-center shadow-2xl relative z-10"
      >
        <div className="mb-10">
          <img src={logoSrc} className="w-20 h-20 mx-auto drop-shadow-[0_0_20px_rgba(16,185,129,0.3)]" />
        </div>
        
        <h2 className="text-2xl font-black mb-1 text-white/90 tracking-tight">Security Check</h2>
        <p className="text-[10px] opacity-30 mb-10 uppercase tracking-[0.3em] font-bold">Authorized Access Only</p>
        
        <div className="relative mb-8">
          <input
            ref={pinInputRef}
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
            className="w-full bg-black/40 border border-white/10 rounded-2xl py-5 text-center text-3xl tracking-[0.6em] font-black outline-none focus:border-emerald-500/50 transition-all text-emerald-500 placeholder:opacity-5"
            placeholder="••••"
            autoFocus
          />
        </div>
        
        <button 
          onClick={handleVerify}
          className="w-full py-5 rounded-2xl font-black text-[10px] tracking-[0.2em] uppercase text-black bg-emerald-500 shadow-[0_10px_30px_rgba(16,185,129,0.2)] active:scale-95 transition-all"
        >
          Unlock Archive
        </button>
      </motion.div>
    </div>
  );
};

export default ViewVault;
                                                 
