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
            { offset: 0, color: "#ffffff" }, // UI Transparent look ke liye dots white
            { offset: 1, color: "#22c55e" },
          ],
        },
      },
      cornersSquareOptions: { type: "extra-rounded", color: "#16a34a" },
      cornersDotOptions: { type: "dot", color: "#ffffff" },
      backgroundOptions: { color: "transparent" }, // UI mein transparent
      imageOptions: { crossOrigin: "anonymous", margin: 10, imageSize: 0.3 },
    });

    qr.append(qrRef.current);

    setTimeout(() => {
      setQrReady(true);
      const end = Date.now() + 1000;
      (function frame() {
        confetti({ particleCount: 4, angle: 60, spread: 55, origin: { x: 0, y: 0.5 }, colors: ["#22c55e", "#2563eb", "#9333ea"] });
        confetti({ particleCount: 4, angle: 120, spread: 55, origin: { x: 1, y: 0.5 }, colors: ["#22c55e", "#2563eb", "#9333ea"] });
        if (Date.now() < end) requestAnimationFrame(frame);
      })();
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.4 }, colors: ["#ffffff", "#22c55e", "#ffd700"] });
    }, 300);
  }, [vaultId, qrUrl]);

  const downloadQR = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!exportRef.current) return;
    
    // Download ke waqt white background container pick karne ke liye html2canvas logic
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

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    const text = "Someone sent you a secret... 🔒";
    if (navigator.share) {
      try { await navigator.share({ title: "SecretGPV", text, url: qrUrl }); } catch {}
    } else {
      navigator.clipboard.writeText(`${text}\n${qrUrl}`);
    }
  };

  const handleView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    window.location.assign(qrUrl);
  };

  // --- ORIGINAL LOADING LOGIC RESTORED ---
  if (!qrReady) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <div ref={qrRef} className="opacity-0 absolute" />
          <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/50 text-sm">Generating QR Code...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-8 animate-fade-in relative">
      <style>{`
        .glow-bg { position:absolute; width:320px; height:320px; border-radius:50%; filter:blur(90px); opacity:.22; pointer-events:none; z-index:0; }
        .glow1 { background:#22c55e; top:-120px; left:-80px; }
        .glow2 { background:#3b82f6; bottom:-120px; right:-80px; }
        
        .download-btn-premium {
          position:relative; overflow:hidden; border:none; cursor:pointer; width:280px; padding:18px 20px;
          border-radius:22px; font-size:18px; font-weight:600; color:white;
          background: linear-gradient(135deg,#22c55e,#16a34a,#15803d);
          box-shadow: 0 14px 35px rgba(34,197,94,.35), inset 0 1px 1px rgba(255,255,255,.25);
          transition:.35s ease;
        }
        .download-btn-premium::before {
          content:""; position:absolute; top:0; left:-120%; width:80%; height:100%;
          background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);
          transform:skewX(-20deg); transition:.8s;
        }
        .download-btn-premium:hover::before { left:130%; }
        .download-btn-premium:hover { transform:translateY(-4px) scale(1.02); }

        .icon-btn-premium {
          width:64px; height:64px; display:flex; justify-content:center; align-items:center; border-radius:22px;
          background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.08);
          backdrop-filter:blur(12px); cursor:pointer; transition:.35s ease;
          box-shadow: inset 0 1px 0 rgba(255,255,255,.05), 0 8px 20px rgba(0,0,0,.3);
        }
        .icon-btn-premium:hover { transform:translateY(-6px) scale(1.08); background:rgba(255,255,255,.12); }
      `}</style>

      <div className="glow-bg glow1"></div>
      <div className="glow-bg glow2"></div>

      <div
        className="relative z-10 p-8 rounded-[35px] text-center"
        style={{
          background: "rgba(255,255,255,0.05)",
          backdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 10px 40px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.05)",
        }}
      >
        {/* HIDDEN EXPORT BOX (For White Download) */}
        <div 
          ref={exportRef}
          style={{ 
            position: 'absolute', left: '-9999px', background: '#ffffff', 
            padding: '20px', paddingBottom: '40px', borderRadius: '20px',
            display: 'flex', flexDirection: 'column', alignItems: 'center' 
          }}
        >
           {/* html2canvas iss div ko scan karega */}
           <div style={{ background: '#ffffff', padding: '10px' }}>
              {/* QR will be captured here */}
              <div dangerouslySetInnerHTML={{ __html: qrRef.current?.innerHTML || "" }} />
           </div>
           <p style={{ color: '#000', marginTop: '10px' }}>{reminder}</p>
        </div>

        {/* --- MAIN UI (Transparent QR) --- */}
        <div className="mb-4">
          {type === "message" && (
            <div className="mb-6">
              <span className="bg-[#22c55e] text-white px-3 py-1 rounded-lg text-[10px] font-bold tracking-widest uppercase">
                SECRET MESSAGE
              </span>
            </div>
          )}

          <div 
            ref={qrRef} 
            className="mb-4 inline-block p-4 rounded-[30px]" 
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)" }} 
          />

          <div className="mb-3 px-2">
            <span className="text-[14px] text-white/80 italic font-light block max-w-[280px] mx-auto leading-relaxed">
              "{reminder}"
            </span>
          </div>
        </div>

        {/* --- PREMIUM NAVIGATION --- */}
        <div className="flex flex-col items-center gap-[28px] mt-7">
          <button className="download-btn-premium" onClick={downloadQR}>
            Download
          </button>

          <div className="flex gap-[18px]">
            <div className="icon-btn-premium" style={{ color: "#22c55e" }} onClick={handleView}>
              <Eye size={28} />
            </div>

            <div className="icon-btn-premium" style={{ color: "#60a5fa" }} onClick={handleShare}>
              <Send size={28} />
            </div>

            <div className="icon-btn-premium" style={{ color: "#e2e8f0" }} onClick={() => { navigator.clipboard.writeText(qrUrl); alert("Copied!"); }}>
              <Copy size={26} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRCodeCard;
