import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { verifyVault } from "@/lib/worker";
import { useAuth } from "@/contexts/AuthContext";
import OrbitalLoader from "@/components/OrbitalLoader";
import { toast } from "sonner";
import { Lock, X, Download, Home, LayoutDashboard, Loader2 } from "lucide-react";
import logoSrc from "@/assets/logo.png";
import { motion, AnimatePresence, useAnimation } from "framer-motion";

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
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);
  
  // Zoom States
  const [isZoomed, setIsZoomed] = useState(false);
  const lastTap = useRef<number>(0);
  
  const pinInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (unlocked && vaultData?.images) {
      vaultData.images.forEach((src) => {
        const img = new Image();
        img.src = src;
      });
    }
  }, [unlocked, vaultData]);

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

  const paginate = (newDirection: number) => {
    if (!vaultData || isZoomed) return; // Zoomed state mein swipe disable
    setDirection(newDirection);
    setImgLoaded(false);
    setIsZoomed(false); // New image pe zoom reset
    setViewerIndex((prev) => (prev + newDirection + vaultData.images.length) % vaultData.images.length);
  };

  // --- DOUBLE TAP DETECTION ---
  const handleDoubleTap = () => {
    const now = Date.now();
    const DOUBLE_PRESS_DELAY = 300;
    if (now - lastTap.current < DOUBLE_PRESS_DELAY) {
      setIsZoomed(!isZoomed);
    }
    lastTap.current = now;
  };

  const downloadImage = async (url: string, name: string) => {
    try {
      const resp = await fetch(url, { mode: "cors" });
      const blob = await resp.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = name;
      link.click();
    } catch { toast.error("Download failed"); }
  };

  const variants = {
    enter: (direction: number) => ({ x: direction > 0 ? 400 : -400, opacity: 0 }),
    center: { zIndex: 1, x: 0, opacity: 1 },
    exit: (direction: number) => ({ zIndex: 0, x: direction < 0 ? 400 : -400, opacity: 0 })
  };

  if (verifying) return <OrbitalLoader text="Checking PIN..." />;

  if (unlocked && vaultData) {
    return (
      <div className="min-h-screen bg-[#0f172a] text-white px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold text-center mb-6">🔓 Unlocked</h1>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {vaultData.images.map((src, i) => (
              <motion.div 
                whileTap={{ scale: 0.96 }}
                key={i} 
                className="aspect-square rounded-2xl overflow-hidden bg-white/5 border border-white/5"
                onClick={() => { setViewerIndex(i); setViewerOpen(true); }}
              >
                <img src={src} className="w-full h-full object-cover" crossOrigin="anonymous" loading="lazy" />
              </motion.div>
            ))}
          </div>
        </div>

        <AnimatePresence>
          {viewerOpen && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/98 flex flex-col items-center justify-center touch-none select-none"
            >
              {/* Header */}
              <div className="absolute top-0 w-full p-6 flex justify-between items-center z-[60]">
                <span className="text-xs font-medium opacity-50 bg-white/10 px-3 py-1 rounded-full">
                  {viewerIndex + 1} / {vaultData.images.length}
                </span>
                <button onClick={() => { setViewerOpen(false); setIsZoomed(false); }} className="p-2 bg-white/10 rounded-full"><X /></button>
              </div>

              {/* Viewer Area */}
              <div className="relative w-full h-full flex items-center justify-center overflow-hidden" onClick={handleDoubleTap}>
                <AnimatePresence initial={false} custom={direction}>
                  <motion.div
                    key={viewerIndex}
                    custom={direction}
                    variants={variants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ x: { type: "spring", stiffness: 350, damping: 35 }, opacity: { duration: 0.2 } }}
                    drag={isZoomed ? false : "x"} // Zoomed state mein drag bundle
                    dragConstraints={{ left: 0, right: 0 }}
                    onDragEnd={(_, info) => {
                      if (info.offset.x < -60) paginate(1);
                      else if (info.offset.x > 60) paginate(-1);
                    }}
                    className="absolute w-full h-full flex items-center justify-center"
                  >
                    <motion.div 
                      animate={{ scale: isZoomed ? 2.5 : 1 }}
                      transition={{ type: "spring", stiffness: 250, damping: 25 }}
                      className="relative flex items-center justify-center"
                    >
                      {!imgLoaded && <Loader2 className="absolute animate-spin text-emerald-500 opacity-50" />}
                      
                      <img
                        src={vaultData.images[viewerIndex]}
                        className={`max-w-full max-h-[85vh] rounded-lg shadow-2xl transition-opacity duration-300 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                        onLoad={() => setImgLoaded(true)}
                        crossOrigin="anonymous"
                        draggable={false}
                      />
                    </motion.div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Instructions / Footer */}
              {!isZoomed && vaultData.downloadAllowed && (
                <motion.div initial={{ y: 20 }} animate={{ y: 0 }} className="absolute bottom-10 z-[60]">
                   <button 
                    onClick={(e) => { e.stopPropagation(); downloadImage(vaultData.images[viewerIndex], `img-${viewerIndex}.jpg`); }}
                    className="flex items-center gap-2 px-8 py-3 rounded-2xl bg-emerald-500 font-bold text-white shadow-lg active:scale-95 transition-transform"
                  >
                    <Download size={18} /> Save
                  </button>
                </motion.div>
              )}
              
              {/* Subtle Zoom Hint */}
              <div className="absolute bottom-4 text-[10px] text-white/20 uppercase tracking-widest pointer-events-none">
                Double tap to {isZoomed ? 'shrink' : 'zoom'}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // PIN ENTRY UI remains same as before...
  return (
    <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center px-4">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-sm p-8 rounded-[2.5rem] bg-white/5 border border-white/10 backdrop-blur-3xl text-center shadow-2xl"
      >
        <img src={logoSrc} className="w-16 h-16 mx-auto mb-6" />
        <h2 className="text-2xl font-bold mb-2">Private Vault</h2>
        <p className="text-sm opacity-40 mb-8">Enter PIN to unlock photos.</p>
        <input
          ref={pinInputRef}
          type="text" inputMode="numeric"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
          className="w-full bg-black/30 border border-white/10 rounded-2xl py-4 text-center text-3xl tracking-[0.4em] font-bold outline-none focus:border-emerald-500/50 transition-all mb-6"
          placeholder="••••"
          autoFocus
        />
        <button onClick={handleVerify} className="w-full py-4 rounded-2xl font-bold text-white bg-gradient-to-r from-emerald-500 to-green-600 shadow-xl shadow-emerald-500/10">
          Unlock Vault
        </button>
      </motion.div>
    </div>
  );
};

export default ViewVault;
    
