import React, { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ArrowLeft } from "lucide-react";

interface TutorialDoc {
  title: string;
  videoUrl?: string;
  videoUrlEn?: string;
  videoUrlUr?: string;
}

const TutorialPlayer: React.FC = () => {
  const { id } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const [tutorial, setTutorial] = useState<TutorialDoc | null>(null);
  const [loading, setLoading] = useState(true);

  const lang = (search.get("lang") || (typeof window !== "undefined" ? localStorage.getItem("tutorial_lang") : null) || "en") as "en" | "ur";

  useEffect(() => {
    if (!id) return;
    getDoc(doc(db, "tutorials", id)).then((snap) => {
      if (snap.exists()) setTutorial(snap.data() as TutorialDoc);
      setLoading(false);
    });
  }, [id]);

  const videoSrc = useMemo(() => {
    if (!tutorial) return "";
    const en = tutorial.videoUrlEn || tutorial.videoUrl || "";
    const ur = tutorial.videoUrlUr || "";
    if (lang === "ur") return ur || en;
    return en || ur;
  }, [tutorial, lang]);

  const handlePlayerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;
    if (e.detail === 2) {
      if (x < width / 3) videoRef.current.currentTime -= 10;
      else if (x > (width * 2) / 3) videoRef.current.currentTime += 10;
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white flex flex-col">
      <div className="fixed top-0 left-0 right-0 flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-black/30 backdrop-blur-md border-b border-white/5 z-50">
        <button onClick={() => navigate("/tutorials")} className="flex items-center gap-2 text-white/70 hover:text-green-400 transition text-sm sm:text-base">
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" /> Back
        </button>
        {tutorial && (
          <h2 className="text-sm sm:text-lg font-medium truncate px-3 flex items-center gap-2">
            {tutorial.title}
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${lang === "ur" ? "bg-green-500/20 text-green-300" : "bg-blue-500/20 text-blue-300"}`}>
              {lang === "ur" ? "UR" : "EN"}
            </span>
          </h2>
        )}
        <div className="w-16 sm:w-20" />
      </div>

      <div className="flex-1 flex items-center justify-center p-0 sm:p-4 lg:p-10 pt-20 sm:pt-24 pb-6 overflow-hidden">
        {loading ? (
          <div className="animate-pulse text-white/20">Loading Player...</div>
        ) : tutorial && videoSrc ? (
          <div
            ref={playerRef}
            className="relative w-full h-full max-w-[90vw] max-h-[80vh] flex items-center justify-center group"
            onMouseDown={handlePlayerClick}
          >
            <div className="absolute inset-0 border-2 sm:border-4 md:border-[6px] border-white/10 rounded-xl sm:rounded-2xl md:rounded-[2rem] shadow-2xl bg-black pointer-events-none z-10"></div>
            <div className="w-full h-full flex items-center justify-center rounded-xl sm:rounded-2xl md:rounded-[2rem] overflow-hidden">
              <video
                ref={videoRef}
                src={videoSrc}
                key={videoSrc}
                className="max-w-full max-h-full aspect-video object-contain"
                controls
                playsInline
                autoPlay
                controlsList="nodownload"
              />
            </div>
            <div className="absolute top-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 px-3 py-1 rounded-full text-[10px] text-white/70 pointer-events-none z-20 hidden md:block">
              Double tap sides to skip 10s
            </div>
          </div>
        ) : (
          <div className="text-center px-6">
            <p className="text-white/70 mb-2">This video is not available in the selected language.</p>
            <button onClick={() => navigate("/tutorials")} className="mt-3 px-5 py-2 rounded-xl bg-green-500 text-white font-semibold">Back to Tutorials</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TutorialPlayer;
