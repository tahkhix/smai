import React, { useEffect, useRef, useState } from "react";
import QRCodeStyling from "qr-code-styling";
import html2canvas from "html2canvas";
import confetti from "canvas-confetti";
import { Eye, Send, Copy, Download } from "lucide-react"; // Icons for new design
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
            { offset: 0, color: "#2563eb" },
            { offset: 0.5, color: "#9333ea" },
            { offset: 1, color: "#22c55e" },
          ],
        },
      },
      cornersSquareOptions: { type: "extra-rounded", color: "#16a34a" },
      cornersDotOptions: { type: "dot", color: "#16a34a" },
      backgroundOptions: { color: "#ffffff" },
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

  const downloadQR = async () => {
    if (!exportRef.current) return;
    await new Promise((r) => setTimeout(r, 200));
    try {
      const canvas = await html2canvas(exportRef.current, {
        backgroundColor: "#ffffff",
        scale: 3,
        useCORS: true,
        logging: false,
        height: exportRef.current.scrollHeight,
        windowHeight: exportRef.current.scrollHeight,
      });
      const link = document.createElement("a");
      link.download = `SecretGPV-${type === "message" ? "Message" : "Vault"}-${vaultId}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      const canvas = await html2canvas(exportRef.current, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
      const link = document.createElement("a");
      link.download = `SecretGPV-${type === "message" ? "Message" : "Vault"}-${vaultId}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    }
  };

  const handleShare = async () => {
    const hookText = type === "message"
      ? "Someone sent you a secret message… it may disappear after you read it 🔒"
      : "Someone sent you a private vault… it may disappear after you view it 🔒";
    if (navigator.share) {
      try { await navigator.share({ title: "SecretGPV", text: hookText, url: qrUrl }); } catch {}
    } else {
      navigator.clipboard.writeText(`${hookText}\n${qrUrl}`);
      alert("Link copied to clipboard!");
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(qrUrl);
    alert("URL copied!");
  };

  if (!qrReady) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/50 text-sm">Generating QR Code...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-8 animate-fade-in relative">
      {/* Background Glows from your design */}
      <div className="absolute w-[320px] h-[320px] rounded-full blur-[90px] opacity-20 bg-[#22c55e] -top-20 -left-20 animate-pulse" />
      <div className="absolute w-[320px] h-[320px] rounded-full blur-[90px] opacity-20 bg-[#3b82f6] -bottom-20 -right-20 animate-pulse delay-700" />

      <div
        className="relative z-10 flex flex-col items-center gap-7 p-[30px] rounded-[30px] bg-white/5 backdrop-blur-[24px] border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.45)]"
      >
        <div
          id="qrExportBox"
          ref={exportRef}
          className="bg-white p-5 pb-[50px] rounded-[20px] flex flex-col items-center overflow-visible"
        >
          {type === "message" && (
            <div className="mb-2">
              <span className="bg-[#22c55e] text-white px-2.5 py-0.5 rounded-lg text-[10px] font-bold tracking-[1px] uppercase">
                SECRET MESSAGE
              </span>
            </div>
          )}

          <div ref={qrRef} className="mb-4 inline-block rounded-[20px]" />

          <div className="mb-3 px-2 text-center">
            <span className="text-[14px] text-[#555] italic font-light block max-w-[280px] mx-auto leading-[1.4]">
              "{reminder}"
            </span>
          </div>

          <div className="flex justify-center items-center text-[10px] font-bold tracking-[2px] uppercase mb-3">
            <span className="text-[#a3a3a3] mr-1.5">POWERED BY</span>
            <span className="text-[#22c55e]">SECRETGPV {type === "message" ? "MESSAGE" : "VAULT"}</span>
          </div>

          {shortCode && (
            <div className="flex justify-center">
              <span className="bg-gradient-to-br from-[#2563eb] to-[#9333ea] text-white px-3.5 py-1 rounded-[10px] text-[12px] font-bold tracking-[2px] font-mono shadow-[0_4px_15px_rgba(37,99,235,0.3)]">
                {shortCode}
              </span>
            </div>
          )}
        </div>

        {/* --- NEW PREMIUM NAVIGATION --- */}
        <div className="flex flex-col items-center gap-7 w-full">
          {/* Download Button */}
          <button 
            onClick={downloadQR}
            className="group relative overflow-hidden border-none outline-none cursor-pointer w-[280px] py-[18px] px-5 rounded-[22px] text-[18px] font-semibold tracking-[0.3px] text-white bg-gradient-to-br from-[#22c55e] via-[#16a34a] to-[#15803d] shadow-[0_14px_35px_rgba(34,197,94,0.35),inset_0_1px_1px_rgba(255,255,255,0.25)] transition-all duration-350 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-[0_18px_40px_rgba(34,197,94,0.45)] active:scale-95"
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
               Download
            </span>
            <div className="absolute top-0 -left-[120%] w-[80%] h-full bg-gradient-to-r from-transparent via-white/35 to-transparent skew-x-[-20deg] transition-all duration-800 group-hover:left-[130%]" />
          </button>

          {/* Action Icons */}
          <div className="flex gap-[18px]">
            {/* View/Preview (Open URL) */}
            <button 
              onClick={() => window.open(qrUrl, "_blank")}
              className="w-16 h-16 flex justify-center items-center rounded-[22px] bg-white/5 border border-white/10 backdrop-blur-md cursor-pointer transition-all duration-350 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_20px_rgba(0,0,0,0.3)] hover:-translate-y-1.5 hover:scale-110 hover:bg-white/10 text-[#22c55e]"
            >
              <Eye size={28} />
            </button>

            {/* Share */}
            <button 
              onClick={handleShare}
              className="w-16 h-16 flex justify-center items-center rounded-[22px] bg-white/5 border border-white/10 backdrop-blur-md cursor-pointer transition-all duration-350 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_20px_rgba(0,0,0,0.3)] hover:-translate-y-1.5 hover:scale-110 hover:bg-white/10 text-[#60a5fa]"
            >
              <Send size={28} />
            </button>

            {/* Copy Link */}
            <button 
              onClick={copyToClipboard}
              className="w-16 h-16 flex justify-center items-center rounded-[22px] bg-white/5 border border-white/10 backdrop-blur-md cursor-pointer transition-all duration-350 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_20px_rgba(0,0,0,0.3)] hover:-translate-y-1.5 hover:scale-110 hover:bg-white/10 text-[#e2e8f0]"
            >
              <Copy size={26} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRCodeCard;
          
