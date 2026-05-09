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
        paddingFn: () => ({ top: 120, bottom: 40, left: 20, right: 20 }),
      });

      lightbox.on('uiRegister', function() {
        // Stylish Download Button with Shine Effect
        lightbox?.pswp?.ui.registerElement({
          name: 'download-btn',
          order: 8,
          isPrimary: true,
          tagName: 'button',
          className: 'icon-btn save',
          html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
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
              toast.success("Saved to device");
            } catch (err) {
              window.open(imageUrl, '_blank');
            }
          }
        });

        // Stylish Search/Zoom Button
        lightbox?.pswp?.ui.registerElement({
          name: 'zoom-btn',
          order: 9,
          isPrimary: true,
          tagName: 'button',
          className: 'icon-btn search',
          html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>',
          onClick: (event, el, pswp) => {
            pswp.zoomTo(pswp.currSlide.zoomLevels.secondary, { x: pswp.viewportSize.x / 2, y: pswp.viewportSize.y / 2 }, 333);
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
      link.download = `Vault_${vaultId?.slice(0, 4)}.zip`;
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
        <style>{`
          /* PhotoSwipe Ultra-Premium Overrides */
          .pswp__top-bar {
            background: rgba(255,255,255,0.08) !important;
            backdrop-filter: blur(30px) saturate(200%) !important;
            -webkit-backdrop-filter: blur(30px) saturate(200%) !important;
            width: 420px !important;
            height: 78px !important;
            padding: 0 18px !important;
            border-radius: 30px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            position: fixed !important;
            top: 40px !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            border: 1px solid rgba(255,255,255,0.18) !important;
            box-shadow: 0 10px 40px rgba(0,0,0,0.25), inset 0 1px 1px rgba(255,255,255,0.12) !important;
            overflow: visible !important;
          }

          /* Neon Glowing Border Animation */
          .pswp__top-bar::before {
            content: "" !important;
            position: absolute !important;
            inset: -2px !important;
            background: linear-gradient(90deg, #ff0080, #7b61ff, #00d4ff, #00ffae, #ff9900, #ff0080) !important;
            background-size: 400% !important;
            animation: borderMove 6s linear infinite !important;
            z-index: -2 !important;
            border-radius: 32px !important;
          }

          /* Inner Glass Layer */
          .pswp__top-bar::after {
            content: "" !important;
            position: absolute !important;
            inset: 1px !important;
            background: rgba(10,10,25,0.9) !important;
            border-radius: 29px !important;
            z-index: -1 !important;
          }

          @keyframes borderMove { 0% { background-position: 0%; } 100% { background-position: 400%; } }

          /* Counter / Info Badge */
          .pswp__counter {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            min-width: 95px !important;
            height: 50px !important;
            background: linear-gradient(135deg, rgba(255,255,255,0.12), rgba(255,255,255,0.04)) !important;
            border: 1px solid rgba(255,255,255,0.08) !important;
            border-radius: 18px !important;
            color: white !important;
            font-size: 18px !important;
            font-weight: 700 !important;
            padding: 0 !important;
            margin: 0 !important;
            opacity: 1 !important;
            box-shadow: inset 0 1px 1px rgba(255,255,255,0.12), 0 5px 20px rgba(0,0,0,0.25) !important;
          }

          /* Buttons Logic */
          .icon-btn {
            position: relative !important;
            width: 52px !important;
            height: 52px !important;
            border-radius: 18px !important;
            background: linear-gradient(145deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03)) !important;
            border: 1px solid rgba(255,255,255,0.08) !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            color: white !important;
            transition: 0.4s ease !important;
            opacity: 1 !important;
            cursor: pointer !important;
          }

          .icon-btn:hover {
            transform: translateY(-6px) scale(1.08) !important;
            box-shadow: 0 15px 25px rgba(0,0,0,0.35), 0 0 20px rgba(255,255,255,0.15) !important;
          }

          .save:hover { background: linear-gradient(135deg,#00c853,#00ff95) !important; }
          .search:hover { background: linear-gradient(135deg,#7b61ff,#00d4ff) !important; }
          .pswp__button--close { order: 10 !important; }
          .pswp__button--close:hover { background: linear-gradient(135deg,#ff004c,#ff7b00) !important; border-radius: 18px !important; }

          /* Hide default PhotoSwipe UI elements */
          .pswp__button--arrow--prev, .pswp__button--arrow--next { background: rgba(255,255,255,0.05) !important; border-radius: 50% !important; }
          .pswp__bg { background: #050816 !important; }
        `}</style>

        {/* Floating Particles for Background Effect */}
        <div className="fixed inset-0 pointer-events-none z-0">
           <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-white/20 rounded-full blur-sm animate-pulse" />
           <div className="absolute bottom-1/4 right-1/3 w-3 h-3 bg-emerald-500/20 rounded-full blur-md animate-bounce" />
        </div>

        <div className="max-w-5xl mx-auto px-4 py-8 relative z-10">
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
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050816] flex flex-col items-center justify-center px-6 relative overflow-hidden">
      {/* Premium Animated Background */}
      <div className="absolute inset-[-40%] bg-[radial-gradient(circle_at_20%_20%,#ff0080_0%,transparent_25%),radial-gradient(circle_at_80%_30%,#7b61ff_0%,transparent_25%),radial-gradient(circle_at_50%_80%,#00d4ff_0%,transparent_30%)] blur-[70px] opacity-20 animate-[spin_20s_linear_infinite]" />
      
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-full max-w-sm p-10 rounded-[3rem] bg-white/[0.02] border border-white/10 backdrop-blur-3xl text-center shadow-2xl relative z-10">
        <img src={logoSrc} className="w-20 h-20 mx-auto mb-10 drop-shadow-2xl" />
        <h2 className="text-3xl font-black mb-1 text-white tracking-tight uppercase">Security</h2>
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
            
