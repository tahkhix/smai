import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ArrowLeft } from "lucide-react";

const TutorialPlayer: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<HTMLDivElement>(null); // Ref for the custom frame
  const [tutorial, setTutorial] = useState<{ title: string; videoUrl: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getDoc(doc(db, "tutorials", id)).then((snap) => {
      if (snap.exists()) setTutorial(snap.data() as any);
      setLoading(false);
    });
  }, [id]);

  // Double Tap Logic (10 sec Forward/Backward)
  const handlePlayerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left; // Click position within the player frame
    const width = rect.width;

    if (e.detail === 2) { // Check for double click
      if (x < width / 3) {
        // Left side double tap
        videoRef.current.currentTime -= 10;
      } else if (x > (width * 2) / 3) {
        // Right side double tap
        videoRef.current.currentTime += 10;
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white flex flex-col">
      {/* Header - Transparent overlay on mobile, solid on desktop */}
      <div className="fixed top-0 left-0 right-0 flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-black/30 backdrop-blur-md border-b border-white/5 z-50">
        <button onClick={() => navigate("/tutorials")} className="flex items-center gap-2 text-white/70 hover:text-green-400 transition text-sm sm:text-base">
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" /> Back
        </button>
        {tutorial && <h2 className="text-sm sm:text-lg font-medium truncate px-3">{tutorial.title}</h2>}
        <div className="w-16 sm:w-20" /> {/* Spacer */}
      </div>

      <div className="flex-1 flex items-center justify-center p-0 sm:p-4 lg:p-10 pt-20 sm:pt-24 pb-6 overflow-hidden">
        {loading ? (
          <div className="animate-pulse text-white/20">Loading Player...</div>
        ) : tutorial ? (
          /* --- CUSTOM RESPONSIVE FRAME START --- */
          <div 
            ref={playerRef}
            className="relative w-full h-full max-w-[90vw] max-h-[80vh] flex items-center justify-center group"
            onMouseDown={handlePlayerClick}
          >
            {/* Glossy Frame - Adaptive based on screen size */}
            <div className="absolute inset-0 border-2 sm:border-4 md:border-[6px] border-white/10 rounded-xl sm:rounded-2xl md:rounded-[2rem] shadow-2xl bg-black pointer-events-none z-10"></div>
            
            {/* The actual video player */}
            <div className="w-full h-full flex items-center justify-center rounded-xl sm:rounded-2xl md:rounded-[2rem] overflow-hidden">
                <video
                    ref={videoRef}
                    src={tutorial.videoUrl}
                    className="max-w-full max-h-full aspect-video object-contain"
                    controls
                    playsInline
                    autoPlay
                    controlsList="nodownload"
                />
            </div>

            {/* Instruction Hint (Visible on hover on desktop, hidden on mobile) */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 px-3 py-1 rounded-full text-[10px] text-white/70 pointer-events-none z-20 hidden md:block">
              Double tap sides to skip 10s
            </div>
          </div>
          /* --- CUSTOM FRAME END --- */
        ) : (
          <p>Video not found.</p>
        )}
      </div>
    </div>
  );
};

export default TutorialPlayer;
