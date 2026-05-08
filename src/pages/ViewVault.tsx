import React, { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { verifyVault } from "@/lib/worker";
import { useAuth } from "@/contexts/AuthContext";
import OrbitalLoader from "@/components/OrbitalLoader";
import { toast } from "sonner";
import { Download, Archive, Loader2, Check } from "lucide-react";
import logoSrc from "@/assets/logo.png";
import { motion, AnimatePresence } from "framer-motion";
import JSZip from "jszip";

// PhotoSwipe Imports
import PhotoSwipeLightbox from 'photoswipe/lightbox';
import 'photoswipe/style.css';

interface VaultData {
  images: string[];
  downloadAllowed?: boolean;
}

const ViewVault: React.FC = () => {
  const { vaultId } = useParams<{ vaultId: string }>();
  const { user } = useAuth();
  
  const [pin, setPin] = useState("");
  const [vaultData, setVaultData] = useState<VaultData | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [zipping, setZipping] = useState(false);

  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const pinInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let lightbox: PhotoSwipeLightbox | null = null;

    if (unlocked && vaultData && !isSelectMode) {
      lightbox = new PhotoSwipeLightbox({
        gallery: '#vault-gallery',
        children: '.pswp-item',
        pswpModule: () => import('photoswipe'),
        // Thoda gap badhaya hai premium feel ke liye
        paddingFn: () => ({ top: 60, bottom: 60, left: 20, right: 20 }),
      });

      // --- ULTRA-MODERN PREMIUM NAVIGATION LOGIC ---
      lightbox.on('uiRegister', function() {
        // 1. Download Button (Modern SVG)
        lightbox?.pswp?.ui.registerElement({
          name: 'download-btn',
          order: 8,
          isPrimary: true,
          tagName: 'button',
          html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
          onClick: async (event, el, pswp) => {
            const imageUrl = pswp.currSlide.data.src;
            if (!imageUrl) return;
            try {
              const response = await fetch(imageUrl);
              const blob = await response.blob();
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `SecretGPV_${Date.now()}.jpg`;
              document.body.appendChild(a);
              a.click();
              window.URL.revokeObjectURL(url);
              document.body.removeChild(a);
              toast.success("Image saved!");
            } catch (err) {
              window.open(imageUrl, '_blank');
            }
          }
        });
      });

      lightbox.init();
    }

    return () => {
      if (lightbox) {
        lightbox.destroy();
        lightbox = null;
      }
    };
  }, [unlocked, vaultData, isSelectMode]);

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
      link.download = `SecretGPV_${vaultId?.slice(0, 4)}.zip`;
      link.click();
      toast.success("ZIP Downloaded!", { id: toastId });
      setIsSelectMode(false);
      setSelectedIndices(new Set());
    } catch { toast.error("Failed to create ZIP", { id: toastId }); }
    finally { setZipping(false); }
  };

  if (verifying) return <OrbitalLoader text="Authenticating..." />;

  if (unlocked && vaultData) {
    return (
      <div className="min-h-screen bg-[#020617] text-white">
        {/* ULTRA-MODERN PREMIUM STYLING */}
        <style>{`
          /* Hide default bar background */
          .pswp__top-bar {
            background: transparent !important;
            padding: 20px !important;
            display: flex !important;
            justify-content: flex-end !important;
            gap: 10px !important;
          }

          /* Round Rectangle Icon Styling (Modern White/Black) */
          .pswp__button {
            background: rgba(255, 255, 255, 0.9) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border-radius: 14px !important; /* Squircle touch */
            width: 42px !important;
            height: 42px !important;
            color: #121212 !important; /* Black Icons */
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            margin: 0 !important;
            box-shadow: 0 8px 20px rgba(0,0,0,0.2) !important;
            transition: all 0.3s cubic-bezier(0.23, 1, 0.32, 1) !important;
            opacity: 1 !important;
          }

          .pswp__button:hover {
            transform: translateY(-2px) scale(1.05) !important;
            background: #ffffff !important;
          }

          .pswp__button svg {
            width: 20px !important;
            height: 20px !important;
            fill: none !important;
            stroke: currentColor !important;
            stroke-width: 2px !important;
          }

          /* Counter Styling (Premium Glass) */
          .pswp__counter {
            height: 42px !important;
            background: rgba(255, 255, 255, 0.1) !important;
            backdrop-filter: blur(10px) !important;
            color: white !important;
            padding: 0 16px !important;
            border-radius: 14px !important;
            display: flex !important;
            align-items: center !important;
            font-size: 12px !important;
            font-weight: 700 !important;
            margin: 0 !important;
            order: -1; /* Move to left side */
            margin-right: auto !important;
            border: 1px solid rgba(255,255,255,0.1) !important;
          }

          /* Specialized Close Button Hover */
          .pswp__button--close:hover {
            color: #ff3b30 !important;
          }

          /* Smooth Entrance Animation for icons */
          .pswp__ui--one-bar .pswp__button {
             animation: premiumFade 0.4s ease-out backwards;
          }

          @keyframes premiumFade {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>

        <div className="max-w-5xl mx-auto px-4 py-8">
          {/* Grid Header */}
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

          <div id="vault-gallery" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 pb-20">
            {vaultData.images.map((src, i) => (
              <div key={i} className="relative overflow-hidden rounded-[1.5rem] bg-white/5 border border-white/5 aspect-square shadow-inner">
                {isSelectMode ? (
                  <div className="w-full h-full cursor-pointer relative z-10" onClick={() => {
                    const next = new Set(selectedIndices);
                    next.has(i) ? next.delete(i) : next.add(i);
                    setSelectedIndices(next);
                  }}>
                    <div className={`absolute top-3 left-3 z-20 w-6 h-6 rounded-full border-2 flex items-center justify-center ${selectedIndices.has(i) ? 'bg-emerald-500 border-emerald-400' : 'bg-black/40 border-white/20'}`}>
                      {selectedIndices.has(i) && <Check size={12} strokeWidth={4} />}
                    </div>
                    <img src={src} className={`w-full h-full object-cover ${selectedIndices.has(i) ? 'opacity-40' : 'opacity-100'}`} crossOrigin="anonymous" />
                  </div>
                ) : (
                  <a href={src} className="pswp-item block w-full h-full group" data-pswp-width="1200" data-pswp-height="1600" target="_blank" rel="noreferrer">
                    <img src={src} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out" crossOrigin="anonymous" loading="lazy" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>

        <AnimatePresence>
          {isSelectMode && selectedIndices.size > 0 && (
            <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm bg-emerald-500 p-4 rounded-[2rem] flex justify-between items-center shadow-2xl">
              <span className="text-white font-black text-[10px] ml-4 uppercase">{selectedIndices.size} Selected</span>
              <button onClick={() => downloadAsZip(Array.from(selectedIndices))} className="bg-black text-white px-8 py-3 rounded-2xl font-black text-[9px] uppercase tracking-widest">Get ZIP</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/5 blur-[120px] rounded-full" />
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-full max-w-sm p-10 rounded-[3rem] bg-white/[0.02] border border-white/10 backdrop-blur-3xl text-center shadow-2xl relative z-10">
        <img src={logoSrc} className="w-20 h-20 mx-auto mb-10 drop-shadow-2xl" />
        <h3 className="text-3xl font-black mb-1 text-white tracking-tight uppercase">SecretGPV</h3>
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
    
