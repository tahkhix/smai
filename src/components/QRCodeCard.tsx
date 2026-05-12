import React, { useEffect, useRef, useState } from "react";
import QRCodeStyling from "qr-code-styling";
import html2canvas from "html2canvas";
import confetti from "canvas-confetti";
import { Eye, Send, Copy } from "lucide-react"; 
import logoSrc from "@/assets/logo.png";

interface QRCodeCardProps {
  vaultId: string;
  reminderText?: string;
  type?: "vault" | "message";
  shortCode?: string;
}

const QRCodeCard: React.FC<QRCodeCardProps> = ({ vaultId, reminderText, type = "vault", shortCode }) => {
  const qrRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const [qrReady, setQrReady] = useState(false);

  const reminder = reminderText || (type === "message"
    ? "This message will disappear after you read it 🔒"
    : "Scan this to unlock your private vault photos");

  const qrUrl = type === "message"
    ? `https://secretgpv.vercel.app/m/${vaultId}`
    : `https://secretgpv.vercel.app/v/${vaultId}`;

  useEffect(() => {
    if (!qrRef.current) return;
    
    // Clear previous QR
    qrRef.current.innerHTML = "";
    setQrReady(false);

    const qr = new QRCodeStyling({
      width: 300,
      height: 300,
      type: "canvas",
      data: qrUrl,
      image: logoSrc,
      dotsOptions: {
        type: "dots",
        gradient: {
          type: "radial",
          colorStops: [
            { offset: 0, color: "#ffffff" }, 
            { offset: 1, color: "#22c55e" },
          ],
        },
      },
      cornersSquareOptions: { type: "extra-rounded", color: "#16a34a" },
      cornersDotOptions: { type: "dot", color: "#ffffff" },
      backgroundOptions: { color: "transparent" },
      imageOptions: { crossOrigin: "anonymous", margin: 10, imageSize: 0.3 },
    });

    qr.append(qrRef.current);

    // 300ms ka delay taaki loading animation dikhe
    const timer = setTimeout(() => {
      setQrReady(true);
      
      // Confetti burst
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.4 }, colors: ["#ffffff", "#22c55e", "#2563eb"] });
    }, 300);

    return () => clearTimeout(timer);
  }, [vaultId, qrUrl]);

  const downloadQR = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!exportRef.current) return;
    try {
      const canvas = await html2canvas(exportRef.current, {
        backgroundColor: "#ffffff",
        scale: 3,
        useCORS: true,
      });
      const link = document.createElement("a");
      link.download = `SecretGPV-${vaultId}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("Export failed", err);
    }
  };

  const handleView = (e: React.MouseEvent) => {
    e.preventDefault();
    window.location.assign(qrUrl);
  };

  return (
    <div className="flex items-center justify-center py-8 animate-fade-in relative min-h-[500px]">
      <style>{`
        .glow-bg { position:absolute; width:320px; height:320px; border-radius:50%; filter:blur(90px); opacity:.22; pointer-events:none; z-index:0; }
        .glow1 { background:#22c55e; top:-10%; left:-10%; }
        .glow2 { background:#3b82f6; bottom:-10%; right:-10%; }
        
        .download-btn-premium {
          position:relative; overflow:hidden; border:none; cursor:pointer; width:280px; padding:18px 20px;
          border-radius:22px; font-size:18px; font-weight:600; color:white;
          background: linear-gradient(135deg,#22c55e,#16a34a,#15803d);
          box-shadow: 0 14px 35px rgba(34,197,94,.35), inset 0 1px 1px rgba(255,255,255,.25);
          transition:.35s ease;
        }
        .icon-btn-premium {
          width:64px; height:64px; display:flex; justify-content:center; align-items:center; border-radius:22px;
          background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.08);
          backdrop-filter:blur(12px); cursor:pointer; transition:.35s ease;
        }
        .icon-btn-premium:hover { transform:translateY(-6px); background:rgba(255,255,255,0.12); }
      `}</style>

      <div className="glow-bg glow1"></div>
      <div className="glow-bg glow2"></div>

      <div className="relative z-10 p-8 rounded-[35px] text-center"
        style={{
          background: "rgba(255,255,255,0.05)",
          backdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 10px 40px rgba(0,0,0,0.45)",
        }}>
        
        {/* --- QR and CONTENT --- */}
        <div className="relative">
          {/* Loading Overlay - Sirf ye hide/show hoga */}
          {!qrReady && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/10 backdrop-blur-sm rounded-3xl">
              <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-white/70 text-sm animate-pulse">Creating Vault...</p>
            </div>
          )}

          {/* MAIN QR (Always there, but blurred during load) */}
          <div className={`transition-all duration-700 ${qrReady ? 'opacity-100 scale-100 blur-0' : 'opacity-0 scale-95 blur-md'}`}>
            {type === "message" && (
              <span className="inline-block mb-4 bg-[#22c55e] text-white px-3 py-1 rounded-lg text-[10px] font-bold tracking-widest uppercase">
                SECRET MESSAGE
              </span>
            )}
            
            <div ref={qrRef} className="p-3 rounded-[30px] inline-block mb-6" 
                 style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)" }} />
            
            <p className="text-white/80 italic font-light text-sm max-w-[260px] mx-auto mb-8">
              "{reminder}"
            </p>
          </div>
        </div>

        {/* --- BUTTONS --- */}
        <div className={`flex flex-col items-center gap-6 transition-all duration-1000 delay-300 ${qrReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <button className="download-btn-premium" onClick={downloadQR}>Download</button>
          
          <div className="flex gap-4">
            <div className="icon-btn-premium text-[#22c55e]" onClick={handleView}><Eye size={28} /></div>
            <div className="icon-btn-premium text-[#60a5fa]" onClick={() => navigator.share?.({ title: "SecretGPV", url: qrUrl })}><Send size={28} /></div>
            <div className="icon-btn-premium text-white" onClick={() => { navigator.clipboard.writeText(qrUrl); alert("Link Copied!"); }}><Copy size={26} /></div>
          </div>
        </div>
      </div>

      {/* HIDDEN EXPORT BOX (For Gallery) */}
      <div ref={exportRef} style={{ position: 'absolute', left: '-9999px', background: '#ffffff', padding: '40px', borderRadius: '40px', textAlign: 'center' }}>
          <div style={{ background: '#ffffff', display: 'inline-block', borderRadius: '20px' }}>
             {/* We clone the canvas here conceptually via html2canvas scanning the DOM */}
             <div dangerouslySetInnerHTML={{ __html: qrRef.current?.innerHTML || "" }} />
          </div>
          <p style={{ color: '#000', marginTop: '20px', fontSize: '20px', fontWeight: 'bold' }}>{reminder}</p>
          <p style={{ color: '#22c55e', marginTop: '10px', fontSize: '14px', letterSpacing: '2px' }}>POWERED BY SECRETGPV</p>
      </div>
    </div>
  );
};

export default QRCodeCard;
