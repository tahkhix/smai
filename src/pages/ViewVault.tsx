import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { verifyVault } from "@/lib/worker";
import { useAuth } from "@/contexts/AuthContext";
import OrbitalLoader from "@/components/OrbitalLoader";
import { toast } from "sonner";
import { Lock, X, Download, Home, LayoutDashboard, Loader2, CheckSquare, Square, Check } from "lucide-react";
import logoSrc from "@/assets/logo.png";
import { motion, AnimatePresence } from "framer-motion";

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
  
  // Selection States
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  
  // Zoom State
  const [isZoomed, setIsZoomed] = useState(false);
  const lastTap = useRef<number>(0);
  const pinInputRef = useRef<HTMLInputElement>(null);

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

  const toggleSelect = (index: number) => {
    const newSelected = new Set(selectedIndices);
    if (newSelected.has(index)) newSelected.delete(index);
    else newSelected.add(index);
    setSelectedIndices(newSelected);
  };

  const downloadImage = async (url: string, index: number) => {
    try {
      const resp = await fetch(url, { mode: "cors" });
      const blob = await resp.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `vault-photo-${index + 1}.jpg`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch { toast.error(`Failed to download image ${index + 1}`); }
  };

  const downloadAll = async () => {
    if (!vaultData) return;
    toast.info("Starting batch download...");
    for (let i = 0; i < vaultData.images.length; i++) {
      await downloadImage(vaultData.images[i], i);
      await new Promise(r => setTimeout(r, 400)); // Gap to prevent browser lag
    }
    toast.success("All images downloaded!");
  };

  const downloadSelected = async () => {
    const indices = Array.from(selectedIndices);
    toast.info(`Downloading ${indices.length} selected photos...`);
    for (const index of indices) {
      await downloadImage(vaultData.images[index], index);
      await new Promise(r => setTimeout(r, 400));
    }
    setIsSelectMode(false);
    setSelectedIndices(new Set());
  };

  // Animations
  const gridContainer = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.04 } } };
  const gridItem = { hidden: { opacity: 0, scale: 0.9, y: 15 }, show: { opacity: 1, scale: 1, y: 0 } };

  if (verifying) return <OrbitalLoader text="Verifying Access..." />;

  if (unlocked && vaultData) {
    return (
      <div className="min-h-screen bg-[#0f172a] text-white px-4 pb-24 pt-6">
        <div className="max-w-5xl mx-auto">
          {/* PREMIUM HEADER ACTIONS */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-10 sticky top-4 z-40 bg-[#0f172a]/80 backdrop-blur-md p-4 rounded-3xl border border-white/5 shadow-2xl">
            <div className="flex items-center gap-3">
              <img src={logoSrc} className="w-8 h-8" alt="logo" />
              <h1 className="text-lg font-bold tracking-tight">VAULT CONTENT</h1>
            </div>
            
            <div className="flex items-center gap-2">
              <button 
                onClick={downloadAll}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-500/30 text-xs font-bold transition-all"
              >
                <Download size={14} className="text-emerald-400" /> DOWNLOAD ALL
              </button>
              <button 
                onClick={() => { setIsSelectMode(!isSelectMode); setSelectedIndices(new Set()); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition-all ${isSelectMode ? 'bg-emerald-500 border-emerald-400 text-white shadow-lg shadow-emerald-500/20' : 'bg-white/5 border-white/10 text-white'}`}
              >
                {isSelectMode ? <Check size={14} /> : <CheckSquare size={14} />} 
                {isSelectMode ? 'EXIT SELECT' : 'SELECT MODE'}
              </button>
            </div>
          </div>

          <motion.div 
            variants={gridContainer} initial="hidden" animate="show"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
          >
            {vaultData.images.map((src, i) => (
              <motion.div 
                key={`${src}-${i}`} variants={gridItem}
                className="aspect-square rounded-2xl overflow-hidden bg-white/5 border border-white/5 relative group"
              >
                {/* Selection Overlay */}
                {isSelectMode && (
                  <div 
                    className="absolute inset-0 z-30 cursor-pointer flex items-start justify-end p-2 bg-black/20 transition-all"
                    onClick={() => toggleSelect(i)}
                  >
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${selectedIndices.has(i) ? 'bg-emerald-500 border-emerald-400 scale-110 shadow-lg' : 'bg-white/10 border-white/30'}`}>
                      {selectedIndices.has(i) && <Check size={14} className="text-white" strokeWidth={4} />}
                    </div>
                  </div>
                )}

                {/* Individual Download Button */}
                {!isSelectMode && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); downloadImage(src, i); }}
                    className="absolute bottom-2 right-2 z-20 p-2 bg-black/60 backdrop-blur-md rounded-xl border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity active:scale-90"
                  >
                    <Download size={14} className="text-emerald-400" />
                  </button>
                )}

                <div className="w-full h-full cursor-pointer" onClick={() => !isSelectMode && (setViewerIndex(i), setViewerOpen(true))}>
                  <img src={src} className="w-full h-full object-cover" crossOrigin="anonymous" loading="lazy" />
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* FLOAT SELECTION BAR */}
          <AnimatePresence>
            {isSelectMode && selectedIndices.size > 0 && (
              <motion.div 
                initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }}
                className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md bg-emerald-500 p-4 rounded-[2rem] flex justify-between items-center shadow-[0_20px_50px_rgba(16,185,129,0.4)] border border-emerald-400"
              >
                <span className="text-white font-black text-sm ml-2">{selectedIndices.size} PHOTOS SELECTED</span>
                <button 
                  onClick={downloadSelected}
                  className="bg-white text-emerald-600 px-6 py-2 rounded-xl font-black text-xs shadow-xl active:scale-95 transition-transform"
                >
                  DOWNLOAD NOW
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-16 flex justify-center gap-4">
            <button onClick={() => navigate("/")} className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-xs font-bold"><Home size={16}/> HOME</button>
            <button onClick={() => navigate(user ? "/dashboard" : "/auth")} className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold"><LayoutDashboard size={16}/> DASHBOARD</button>
          </div>
        </div>

        {/* IMAGE VIEWER MODAL - (Peley wala smooth zoom logic) */}
        <AnimatePresence>
          {viewerOpen && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-black/98 flex flex-col items-center justify-center touch-none"
            >
              <div className="absolute top-0 w-full p-6 flex justify-between items-center z-[110]">
                <span className="text-[10px] font-black opacity-40 bg-white/10 px-3 py-1 rounded-full uppercase tracking-tighter">Photo {viewerIndex + 1} / {vaultData.images.length}</span>
                <button onClick={() => setViewerOpen(false)} className="p-3 bg-white/10 rounded-full text-white/70"><X size={20}/></button>
              </div>

              {/* Main Image logic remains same... */}
              <div className="relative w-full h-full flex items-center justify-center" onClick={() => setIsZoomed(!isZoomed)}>
                 <motion.img
                    animate={{ scale: isZoomed ? 2.5 : 1 }}
                    src={vaultData.images[viewerIndex]}
                    className="max-w-[95%] max-h-[85vh] rounded-xl shadow-2xl"
                    onLoad={() => setImgLoaded(true)}
                    crossOrigin="anonymous"
                  />
              </div>

              {!isZoomed && (
                <div className="absolute bottom-12 flex gap-4">
                   <button onClick={() => downloadImage(vaultData.images[viewerIndex], viewerIndex)} className="px-10 py-4 rounded-2xl bg-emerald-500 font-black text-white shadow-xl active:scale-95 transition-transform flex items-center gap-2">
                    <Download size={20} /> SAVE
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // --- PIN ENTRY UI (Same as before) ---
  return (
    <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center px-4">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-sm p-8 rounded-[3rem] bg-white/5 border border-white/10 backdrop-blur-3xl text-center shadow-2xl"
      >
        <img src={logoSrc} className="w-20 h-20 mx-auto mb-8 drop-shadow-2xl" />
        <h2 className="text-3xl font-black mb-2 tracking-tight">PROTECTED</h2>
        <p className="text-sm opacity-40 mb-10 px-4 font-medium">Enter PIN to view photos.</p>
        <input
          ref={pinInputRef} type="text" inputMode="numeric" value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
          className="w-full bg-black/40 border border-white/10 rounded-[1.5rem] py-5 text-center text-3xl tracking-[0.4em] font-black outline-none focus:border-emerald-500/50 mb-6"
          placeholder="••••" autoFocus
        />
        <button onClick={handleVerify} className="w-full py-5 rounded-[1.5rem] font-black text-white bg-gradient-to-br from-emerald-400 to-green-600 shadow-xl active:scale-95 transition-all">
          UNLOCK NOW
        </button>
      </motion.div>
    </div>
  );
};

export default ViewVault;
    
