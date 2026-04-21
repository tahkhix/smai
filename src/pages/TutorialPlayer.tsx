import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ArrowLeft } from "lucide-react";

const TutorialPlayer: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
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
  const handleVideoClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left; // Click position within the player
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
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 bg-black/20 backdrop-blur-md border-b border-white/10">
        <button onClick={() => navigate("/tutorials")} className="flex items-center gap-2 text-white/60 hover:text-green-400 transition">
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
        {tutorial && <h2 className="text-lg font-medium">{tutorial.title}</h2>}
        <div className="w-20" />
      </div>

      <div className="flex-1 flex items-center justify-center p-4 lg:p-10">
        {loading ? (
          <div className="animate-pulse text-white/20">Loading Player...</div>
        ) : tutorial ? (
          /* --- CUSTOM FRAME START --- */
          <div 
            className="relative w-full max-w-5xl group border-[6px] border-white/5 rounded-[2rem] overflow-hidden shadow-2xl bg-black"
            onMouseDown={handleVideoClick} 
          >
            {/* Glossy Overlay for Frame Effect */}
            <div className="absolute inset-0 pointer-events-none border-[1px] border-white/10 rounded-[1.8rem] z-10"></div>
            
            <video
              ref={videoRef}
              src={tutorial.videoUrl}
              className="w-full aspect-video object-contain"
              controls
              playsInline
              autoPlay
              controlsList="nodownload"
            />

            {/* Instruction Hint (Visible on hover) */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 px-3 py-1 rounded-full text-[10px] text-white/70 pointer-events-none">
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
