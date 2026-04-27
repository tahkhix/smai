import React, { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ArrowLeft, Play, Pause, Maximize, Minimize, RotateCcw, RotateCw } from "lucide-react";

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
  const containerRef = useRef<HTMLDivElement>(null);
  const lastTap = useRef<number>(0);

  const [tutorial, setTutorial] = useState<TutorialDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [brightness, setBrightness] = useState(1);
  const [progress, setProgress] = useState(0);

  const lang = (search.get("lang") || localStorage.getItem("tutorial_lang") || "en") as "en" | "ur";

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
    return lang === "ur" ? ur || en : en || ur;
  }, [tutorial, lang]);

  // Controls auto-hide
  useEffect(() => {
    let timeout: any;
    if (showControls && playing) {
      timeout = setTimeout(() => setShowControls(false), 3000);
    }
    return () => clearTimeout(timeout);
  }, [showControls, playing]);

  // Handle Fullscreen & Rotation (The "Jarvis" Style)
  const toggleFullscreen = async () => {
    if (!containerRef.current) return;

    try {
      if (!document.fullscreenElement) {
        if (containerRef.current.requestFullscreen) {
          await containerRef.current.requestFullscreen();
          // Force Landscape on Mobile
          if (window.screen.orientation && (window.screen.orientation as any).lock) {
            await (window.screen.orientation as any).lock("landscape").catch(() => {});
          }
          setIsFullscreen(true);
        }
      } else {
        await document.exitFullscreen();
        if (window.screen.orientation && window.screen.orientation.unlock) {
          window.screen.orientation.unlock();
        }
        setIsFullscreen(false);
      }
    } catch (e) {
      console.error("Rotation error:", e);
    }
  };

  // Sync state with browser fullscreen changes
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const handleInteraction = (e: any) => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      // Double Tap Seek
      const rect = containerRef.current!.getBoundingClientRect();
      const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
      if (x < rect.width / 2) videoRef.current!.currentTime -= 10;
      else videoRef.current!.currentTime += 10;
    } else {
      setShowControls(!showControls);
    }
    lastTap.current = now;
  };

  if (loading) return <div className="h-screen bg-black flex items-center justify-center">Loading...</div>;

  return (
    <div className={`h-screen bg-black text-white flex flex-col transition-all duration-500`}>
      
      {/* 1. TOP HEADER (Hidden in Fullscreen) */}
      {!isFullscreen && (
        <div className="p-4 flex items-center gap-4 bg-black/50 z-50">
          <button onClick={() => navigate(-1)}><ArrowLeft /></button>
          <p className="truncate font-medium">{tutorial?.title}</p>
        </div>
      )}

      {/* 2. VIDEO CONTAINER (Rotates & Expands) */}
      <div 
        ref={containerRef}
        className={`relative bg-black overflow-hidden transition-all duration-500 
          ${isFullscreen ? 'w-full h-full' : 'w-full aspect-video'}`}
        onClick={handleInteraction}
      >
        <video
          ref={videoRef}
          src={videoSrc}
          className="w-full h-full object-contain"
          style={{ filter: `brightness(${brightness})` }}
          playsInline
          autoPlay
          onTimeUpdate={() => setProgress((videoRef.current!.currentTime / videoRef.current!.duration) * 100)}
        />

        {/* CONTROLS OVERLAY */}
        <div className={`absolute inset-0 bg-black/40 flex flex-col justify-between p-6 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          <div className="flex-1 flex items-center justify-center gap-12">
             <button onClick={(e) => {e.stopPropagation(); videoRef.current!.currentTime -= 10}}><RotateCcw size={30}/></button>
             <button onClick={(e) => {e.stopPropagation(); playing ? videoRef.current?.pause() : videoRef.current?.play()}} className="bg-white/20 p-5 rounded-full">
               {playing ? <Pause size={35} fill="white"/> : <Play size={35} fill="white"/>}
             </button>
             <button onClick={(e) => {e.stopPropagation(); videoRef.current!.currentTime += 10}}><RotateCw size={30}/></button>
          </div>

          <div className="w-full space-y-3">
            <div className="h-1 bg-white/20 rounded-full overflow-hidden">
               <div className="h-full bg-red-600" style={{width: `${progress}%`}} />
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs">HD 1080p</span>
              <button onClick={(e) => {e.stopPropagation(); toggleFullscreen()}}>
                {isFullscreen ? <Minimize size={22}/> : <Maximize size={22}/>}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. DETAILS SECTION (Gayab ho jayegi jab Fullscreen hoga) */}
      {!isFullscreen && (
        <div className="flex-1 bg-[#0f0f0f] p-4 overflow-y-auto">
          <h2 className="text-xl font-bold mb-2">{tutorial?.title}</h2>
          <div className="flex items-center gap-3 mb-4">
             <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center font-bold">I</div>
             <div>
                <p className="text-sm font-bold">Inventor Usman</p>
                <p className="text-xs text-gray-400">39.4k subscribers</p>
             </div>
             <button className="ml-auto bg-white text-black px-4 py-1.5 rounded-full text-sm font-bold">Subscribe</button>
          </div>
          
          <div className="flex gap-2 overflow-x-auto pb-2">
             <button className="bg-white/10 px-4 py-2 rounded-full text-sm flex items-center gap-2">👍 322</button>
             <button className="bg-white/10 px-4 py-2 rounded-full text-sm flex items-center gap-2">🔗 Share</button>
             <button className="bg-white/10 px-4 py-2 rounded-full text-sm">Ask AI</button>
          </div>

          <div className="mt-4 bg-white/10 p-3 rounded-xl text-sm">
             <p className="font-bold">Comments 36</p>
             <p className="text-gray-300 mt-1">Hey bro... can you please tell me your journey...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default TutorialPlayer;
                                     
