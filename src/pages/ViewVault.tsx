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
        paddingFn: (viewportSize) => {
          return viewportSize.x < 700 
            ? { top: 110, bottom: 20, left: 10, right: 10 } 
            : { top: 120, bottom: 40, left: 40, right: 40 };
        },
        // Remove default arrows logic
        showHideAnimationType: 'fade',
      });

      lightbox.on('uiRegister', function() {
        // Stylish Download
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
              toast.success("Saved");
            } catch (err) { window.open(imageUrl, '_blank'); }
          }
        });

        // Zoom Button
        lightbox?.pswp?.ui.registerElement({
          name: 'zoom-btn',
          order: 9,
          isPrimary: true,
          tagName: 'button',
          className: 'icon-btn search',
          html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>',
          onClick: (event, el, pswp) => pswp.zoomTo(1.5, { x: pswp.viewportSize.x / 2, y: pswp.viewportSize.y / 2 }, 333)
        });
      });

      lightbox.init();
    }

    return () => { lightbox?.destroy(); lightbox = null; };
  }, [unlocked, vaultData, isSelectMode]);

  const handleVerify = async () => {
    if (!pin || !vaultId) return toast.error("Enter a valid PIN");
    setVerifying(true);
    try {
      const res = await verifyVault(vaultId, pin);
      setVaultData({ images: res.images || [], downloadAllowed: res.downloadAllowed !== false });
      setUnlocked(true);
    } catch (err) { toast.error("Wrong PIN"); }
    finally { setVerifying(false); }
  };

  if (verifying) return <OrbitalLoader text="Authenticating..." />;

  if (unlocked && vaultData) {
    return (
      <div className="min-h-screen bg-[#050816] text-white overflow-x-hidden">
        <style>{`
          /* Hide Default Arrows & Elements */
          .pswp__button--arrow--prev, .pswp__button--arrow--next, .pswp__button--zoom { display: none !important; }

          /* Responsive Ultra-Premium Navigation Bar */
          .pswp__top-bar {
            background: rgba(10,10,25,0.85) !important;
            backdrop-filter: blur(20px) saturate(180%) !important;
            width: 90% !important;
            max-width: 420px !important;
            height: 65px !important;
            border-radius: 25px !important;
            top: 25px !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            border: 1px solid rgba(255,255,255,0.1) !important;
            padding: 0 12px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            overflow: visible !important;
          }

          /* Glowing Border */
          .pswp__top-bar::before {
            content: ""; position: absolute; inset: -1px;
            background: linear-gradient(90deg, #ff0080, #7b61ff, #00d4ff, #00ffae, #ff0080);
            background-size: 300%; border-radius: 26px; z-index: -2;
            animation: borderMove 4s linear infinite;
          }

          @keyframes borderMove { 0% { background-position: 0%; } 100% { background-position: 300%; } }

          /* Mobile Friendly Counter */
          .pswp__counter {
            background: rgba(255,255,255,0.05) !important;
            height: 40px !important; min-width: 70px !important;
            border-radius: 12px !important; font-size: 14px !important;
            font-weight: 700 !important; color: #b9c0ff !important;
            display: flex !important; align-items: center !important;
            justify-content: center !important; padding: 0 10px !important;
            opacity: 1 !important; margin: 0 !important;
          }

          /* Compact Buttons for Mobile */
          .icon-btn {
            width: 42px !important; height: 42px !important;
            border-radius: 12px !important; background: rgba(255,255,255,0.05) !important;
            display: flex !important; align-items: center !important; justify-content: center !important;
            color: white !important; transition: 0.3s !important; border: 1px solid rgba(255,255,255,0.1) !important;
          }

          .icon-btn svg { width: 18px !important; height: 18px !important; }

          /* Premium Image Frame in Viewer */
          .pswp__img {
            border-radius: 20px !important;
            box-shadow: 0 30px 60px rgba(0,0,0,0.8) !important;
            border: 1px solid rgba(255,255,255,0.1) !important;
            background: rgba(255,255,255,0.02) !important;
          }
        `}</style>

        <div className="max-w-6xl mx-auto px-5 py-10">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex justify-between items-center mb-10">
             <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
                  <Archive size={14} className="text-emerald-500" />
                </div>
                <div>
                   <h1 className="text-xs font-black tracking-widest uppercase text-white/40">Secured Vault</h1>
                   <p className="text-[10px] font-bold text-emerald-500/60 uppercase">{vaultData.images.length} Objects</p>
                </div>
             </div>
             <button onClick={() => setIsSelectMode(!isSelectMode)} className="px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black tracking-widest uppercase hover:bg-white/10 transition-all">
                {isSelectMode ? 'Cancel' : 'Select'}
             </button>
          </motion.div>

          <motion.div layout className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            <AnimatePresence mode="popLayout">
              {vaultData.images.map((src, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.4, delay: i * 0.05 }}
                  className="relative group aspect-[3/4] rounded-3xl overflow-hidden border border-white/5 bg-white/[0.02] shadow-2xl"
                >
                  {isSelectMode ? (
                    <div className="w-full h-full cursor-pointer" onClick={() => {
                      const next = new Set(selectedIndices);
                      next.has(i) ? next.delete(i) : next.add(i);
                      setSelectedIndices(next);
                    }}>
                      <div className={`absolute top-4 left-4 z-20 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${selectedIndices.has(i) ? 'bg-emerald-500 border-emerald-400 scale-110' : 'bg-black/40 border-white/20'}`}>
                        {selectedIndices.has(i) && <Check size={12} strokeWidth={4} />}
                      </div>
                      <img src={src} className={`w-full h-full object-cover transition-opacity ${selectedIndices.has(i) ? 'opacity-30' : 'opacity-100'}`} crossOrigin="anonymous" />
                    </div>
                  ) : (
                    <a href={src} className="pswp-item block w-full h-full" data-pswp-width="1200" data-pswp-height="1600">
                      <img src={src} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" crossOrigin="anonymous" loading="lazy" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Action Bar for Selection */}
        <AnimatePresence>
          {isSelectMode && selectedIndices.size > 0 && (
            <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-xs bg-emerald-500 p-3 rounded-3xl flex justify-between items-center shadow-[0_20px_50px_rgba(16,185,129,0.3)]">
              <span className="text-black font-black text-[10px] ml-4 uppercase">{selectedIndices.size} Selected</span>
              <button onClick={() => {/* Zip Logic */}} className="bg-black text-white px-6 py-3 rounded-2xl font-black text-[9px] uppercase tracking-widest active:scale-95 transition-transform">Download ZIP</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050816] flex flex-col items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,#7b61ff10_0%,transparent_50%)]" />
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm p-10 rounded-[3rem] bg-white/[0.02] border border-white/10 backdrop-blur-3xl text-center relative z-10">
        <img src={logoSrc} className="w-16 h-16 mx-auto mb-8 opacity-80" />
        <h2 className="text-2xl font-black mb-1 text-white tracking-tight uppercase">Security</h2>
        <p className="text-[9px] opacity-30 mb-8 tracking-[0.4em] font-bold uppercase">Enter Access PIN</p>
        <input
          ref={pinInputRef} type="password" inputMode="numeric" value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
          className="w-full bg-black/40 border border-white/10 rounded-2xl py-5 text-center text-3xl tracking-[0.5em] font-black outline-none focus:border-emerald-500/50 text-emerald-500 mb-8"
          placeholder="••••" autoFocus
        />
        <button onClick={handleVerify} className="w-full py-5 rounded-2xl font-black text-[10px] tracking-[0.2em] uppercase text-black bg-emerald-500 active:scale-95 transition-all shadow-lg shadow-emerald-500/20">Unlock Archive</button>
      </motion.div>
    </div>
  );
};

export default ViewVault;
            
