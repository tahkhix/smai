import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { verifyVault } from "@/lib/worker";
import { useAuth } from "@/contexts/AuthContext";
import OrbitalLoader from "@/components/OrbitalLoader";
import { toast } from "sonner";
import { Lock, X, Download, Home, LayoutDashboard, Loader2, CheckSquare, Check } from "lucide-react";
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
  
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [isZoomed, setIsZoomed] = useState(false);
  
  const lastTap = useRef<number>(0);
  const pinInputRef = useRef<HTMLInputElement>(null);

  // Jab viewer khule toh body scroll lock ho jaye, close par wapis aa jaye
  useEffect(() => {
    if (viewerOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'auto';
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
    } catch { toast.error(`Download failed`); }
  };

  const downloadAll = async () => {
    if (!vaultData) return;
    toast.info("Downloading all photos...");
    for (let i = 0; i < vaultData.images.length; i++) {
      await downloadImage(vaultData.images[i], i);
      await new Promise(r => setTimeout(r, 400));
    }
  };

  const paginate = (newDirection: number) => {
    if (!vaultData || isZoomed) return;
    setDirection(newDirection);
    setImgLoaded(false);
    setIsZoomed(false);
    setViewerIndex((prev) => (prev + newDirection + vaultData.images.length) % vaultData.images.length);
  };

  const gridContainer = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.03 } } };
  const gridItem = { hidden: { opacity: 0, y: 15 }, show: { opacity: 1, y: 0 } };

  if (verifying) return <OrbitalLoader text="Checking security..." />;

  if (unlocked && vaultData) {
    return (
      <div className="min-h-screen bg-[#0f172a] text-white">
        <div className="max-w-5xl mx-auto px-4 py-8">
          
          {/* Header */}
          <div className="flex justify-between items-center mb-8 sticky top-0 z-40 bg-[#0f172a]/80 backdrop-blur-md py-4 rounded-b-2xl border-b border-white/5">
            <h1 className="text-xl font-black">VAULT</h1>
            <div className="flex gap-2">
              <button onClick={downloadAll} className="p-2 bg-white/5 rounded-xl border border-white/10"><Download size={18}/></button>
              <button 
                onClick={() => { setIsSelectMode(!isSelectMode); setSelectedIndices(new Set()); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${isSelectMode ? 'bg-emerald-500 border-emerald-400' : 'bg-white/5 border-white/10'}`}
              >
                {isSelectMode ? 'EXIT' : 'SELECT'}
              </button>
            </div>
          </div>

          {/* Sequential Grid (Ab ye normal scroll hoga) */}
          <motion.div 
            variants={gridContainer} initial="hidden" animate="show"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
          >
            {vaultData.images.map((src, i) => (
              <motion.div 
                key={`${src}-${i}`} variants={gridItem}
                className="aspect-square rounded-2xl overflow-hidden bg-white/5 border border-white/5 relative"
              >
                {isSelectMode && (
                  <div className="absolute inset-0 z-30 cursor-pointer p-2" onClick={() => toggleSelect(i)}>
                    <div className={`w-6 h-6 rounded-full border-2 ${selectedIndices.has(i) ? 'bg-emerald-500 border-emerald-400' : 'bg-white/20'}`} />
                  </div>
                )}
                <div className="w-full h-full cursor-pointer" onClick={() => !isSelectMode && (setViewerIndex(i), setViewerOpen(true))}>
                  <img src={src} className="w-full h-full object-cover" crossOrigin="anonymous" loading="lazy" />
                </div>
              </motion.div>
            ))}
          </motion.div>

          <div className="mt-12 flex justify-center gap-4">
             <button onClick={() => navigate("/")} className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-xs font-bold">HOME</button>
             <button onClick={() => navigate("/dashboard")} className="px-6 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">DASHBOARD</button>
          </div>
        </div>

        {/* --- PREMIUM VIEWER (Ismein touch-none rahega) --- */}
        <AnimatePresence>
          {viewerOpen && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-black/98 flex flex-col items-center justify-center touch-none"
            >
              <div className="absolute top-0 w-full p-6 flex justify-between items-center z-[110]">
                <span className="text-[10px] font-black opacity-40 bg-white/10 px-3 py-1 rounded-full uppercase tracking-widest">Photo {viewerIndex + 1} / {vaultData.images.length}</span>
                <button onClick={() => setViewerOpen(false)} className="p-3 bg-white/10 rounded-full text-white/70"><X size={20}/></button>
              </div>

              <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                <motion.div
                  key={viewerIndex}
                  initial={{ x: direction > 0 ? 300 : -300, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: direction < 0 ? 300 : -300, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  onDragEnd={(_, info) => {
                    if (info.offset.x < -60) paginate(1);
                    else if (info.offset.x > 60) paginate(-1);
                  }}
                  className="absolute w-full h-full flex items-center justify-center p-4"
                >
                  <motion.img
                    onDoubleClick={() => setIsZoomed(!isZoomed)}
                    animate={{ scale: isZoomed ? 2.5 : 1 }}
                    src={vaultData.images[viewerIndex]}
                    className="max-w-full max-h-[85vh] rounded-xl shadow-2xl"
                    crossOrigin="anonymous"
                  />
                </motion.div>
              </div>

              {!isZoomed && (
                <div className="absolute bottom-12">
                   <button onClick={() => downloadImage(vaultData.images[viewerIndex], viewerIndex)} className="px-10 py-4 rounded-2xl bg-emerald-500 font-black text-white shadow-xl flex items-center gap-2">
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

  // PIN Entry (Aapka purana wala PIN UI)
  return (
    <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center px-4">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-sm p-8 rounded-[3rem] bg-white/5 border border-white/10 backdrop-blur-3xl text-center shadow-2xl"
      >
        <img src={logoSrc} className="w-20 h-20 mx-auto mb-8 drop-shadow-2xl" />
        <h2 className="text-3xl font-black mb-2 tracking-tight uppercase">Protected</h2>
        <p className="text-sm opacity-40 mb-10 px-4">Enter PIN to view photos.</p>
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
  
