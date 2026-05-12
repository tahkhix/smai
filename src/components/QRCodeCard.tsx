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
  const [qrInstance, setQrInstance] = useState<QRCodeStyling | null>(null);

  const reminder = reminderText || (type === "message"
    ? "This message will disappear after you read it 🔒"
    : "Scan this to unlock your private vault photos");

  const qrUrl = type === "message"
    ? `https://secretgpv.vercel.app/m/${vaultId}`
    : `https://secretgpv.vercel.app/v/${vaultId}`;

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!qrRef.current) return;
      qrRef.current.innerHTML = "";
      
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
              { offset: 0, color: "#ffffff" }, // UI mein white dots premium lagenge
              { offset: 1, color: "#22c55e" },
            ],
          },
        },
        cornersSquareOptions: { type: "extra-rounded", color: "#22c55e" },
        cornersDotOptions: { type: "dot", color: "#ffffff" },
        backgroundOptions: { color: "transparent" }, // Transparent for UI
        imageOptions: { crossOrigin: "anonymous", margin: 10, imageSize: 0.3 },
      });

      qr.append(qrRef.current);
      setQrInstance(qr);
      setQrReady(true);

      const end = Date.now() + 1000;
      (function frame() {
        confetti({ particleCount: 4, angle: 60, spread: 55, origin: { x: 0, y: 0.5 }, colors: ["#22c55e", "#2563eb", "#9333ea"] });
        confetti({ particleCount: 4, angle: 120, spread: 55, origin: { x: 1, y: 0.5 }, colors: ["#22c55e", "#2563eb", "#9333ea"] });
        if (Date.now() < end) requestAnimationFrame(frame);
      })();
    }, 100);

    return () => clearTimeout(timer);
  }, [vaultId, qrUrl]);

  const downloadQR = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!exportRef.current || !qrInstance) return;

    try {
      // 1. Temporary QR color change for download (Premium Look on White)
      qrInstance.update({
        backgroundOptions: { color: "#ffffff" },
        dotsOptions: {
          gradient: {
            type: "radial",
            colorStops: [{ offset: 0, color: "#2563eb" }, { offset: 1, color: "#22c55e" }]
          }
        }
      });

      // Thora wait taaki QR update ho jaye
      await new Promise(r => setTimeout(r, 100));

      const canvas = await html2canvas(exportRef.current, {
        backgroundColor: "#ffffff",
        scale: 3,
        useCORS: true,
      });

      const link = document.createElement("a");
      link.download = `SecretGPV-${vaultId}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();

      // 2. Revert back to Transparent UI
      qrInstance.update({
        backgroundOptions: { color: "transparent" },
        dotsOptions: {
          gradient: {
            type: "radial",
            colorStops: [{ offset: 0, color: "#ffffff" }, { offset: 1, color: "#22c55e" }]
          }
        }
      });
    } catch (err) {
      console.error("Export failed", err);
    }
  };

  return (
    <div className="flex items-center justify-center py-8 animate-fade-in relative min-h-[600px]">
      <style>{`
        .glow-bg { position:absolute; width:320px; height:320px; border-radius:50%; filter:blur(90px); opacity:.22; pointer-events:none; z-index:0; }
        .glow1 { background:#22c55e; top:0; left:0; }
        .glow2 { background:#3b82f6; bottom:0; right:0; }
        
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

      <div className="relative z-10 p-8 rounded-[35px] text-center"
        style={{
          background: "rgba(255,255,255,0.05)",
          backdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 10px 40px rgba(0,0,0,.45)",
        }}>
        
        {/* EXPORT BOX (Hidden White Background for html2canvas to pick up) */}
        <div id="qrExportBox" ref={exportRef} style={{
            position: 'absolute', left: '-9999px', // Screen se bahar par DOM mein hai
            background: "#ffffff", padding: "20px", paddingBottom: "40px",
            borderRadius: "20px", display: "flex", flexDirection: "column", alignItems: "center",
          }}>
            {/* Same content as UI but styled for white export */}
            <div ref={null} className="mb-4 inline-block bg-white" /> 
            {/* Note: Export uses the actual canvas from qrRef during html2canvas */}
        </div>

        {/* --- MAIN UI QR (Transparent) --- */}
        <div className="flex flex-col items-center mb-4">
          {type === "message" && (
            <span className="mb-4 bg-[#22c55e] text-white px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase">
              SECRET MESSAGE
            </span>
          )}
          
          <div ref={qrRef} className="p-2 rounded-3xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }} />

          <p className="mt-6 text-white/80 italic font-light text-sm max-w-[260px] leading-relaxed">
            "{reminder}"
          </p>
        </div>

        {/* PREMIUM NAVIGATION */}
        <div className="flex flex-col items-center gap-6 mt-8">
          <button className="download-btn-premium" onClick={downloadQR}>
            Download
          </button>

          <div className="flex gap-4">
            <div className="icon-btn-premium" style={{ color: "#22c55e" }} onClick={() => window.location.href = qrUrl}>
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
              
