import React, { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ArrowLeft, Play, Pause, Maximize, Minimize, MoreVertical } from "lucide-react";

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

  // Controls auto-hide (3 seconds)
  useEffect(() => {
    let timeout: any;
    if (showControls && playing) {
      timeout = setTimeout(() => setShowControls(false), 3000);
    }
    return () => clearTimeout(timeout);
  }, [showControls, playing]);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        if (window.screen.orientation && (window.screen.orientation as any).lock) {
          await (window.screen.orientation as any).lock("landscape").catch(() => {});
        }
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const handleInteraction = (e: any) => {
    const now = Date.now();
    const rect = containerRef.current!.getBoundingClientRect();
    const clientX = e.clientX || e.touches?.[0]?.clientX;
    const x = clientX - rect.left;

    if (now - lastTap.current < 300) {
      // Double Tap to Seek (Clean logic)
      if (x < rect.width / 2) videoRef.current!.currentTime -= 10;
      else videoRef.current!.currentTime += 10;
      setShowControls(true);
    } else {
      setShowControls(!showControls);
    }
    lastTap.current = now;
  };

  if (loading) return <div className="h-screen bg-black flex items-center justify-center text-white">Loading...</div>;

  return (
    <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
      
      {/* 1. TOP HEADER (YouTube Style) */}
      {!isFullscreen && (
        <div className="p-3 flex items-center justify-between bg-black z-50">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)}><ArrowLeft /></button>
            <p className="text-sm font-medium truncate max-w-[200px]">{tutorial?.title}</p>
          </div>
          <div className="flex gap-4">
             <MoreVertical size={20} />
          </div>
        </div>
      )}

      {/* 2. VIDEO PLAYER AREA */}
      <div 
        ref={containerRef}
        className={`relative bg-black flex items-center justify-center transition-all duration-500 
          ${isFullscreen ? 'w-screen h-screen' : 'w-full aspect-video'}`}
        onClick={handleInteraction}
      >
        <video
          ref={videoRef}
          src={videoSrc}
          className="w-full h-full object-contain"
          playsInline
          autoPlay
          onTimeUpdate={() => setProgress((videoRef.current!.currentTime / videoRef.current!.duration) * 100)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />

        {/* CONTROLS OVERLAY */}
        <div className={`absolute inset-0 bg-black/40 flex flex-col justify-between p-4 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          
          {/* Top Controls in Fullscreen */}
          <div className="flex justify-between items-center">
            {isFullscreen && <p className="text-sm font-medium">{tutorial?.title}</p>}
            <div />
          </div>

          {/* Center Play/Pause */}
          <div className="flex items-center justify-center">
            <button 
              onClick={(e) => { e.stopPropagation(); playing ? videoRef.current?.pause() : videoRef.current?.play(); }}
              className="bg-black/20 p-5 rounded-full backdrop-blur-sm border border-white/10"
            >
              {playing ? <Pause size={35} fill="white"/> : <Play size={35} fill="white"/>}
            </button>
          </div>

          {/* Bottom Bar */}
          <div className="w-full space-y-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center text-[10px] mb-1">
               <span>{new Date(videoRef.current?.currentTime || 0 * 1000).toISOString().substr(14, 5)} / {new Date(videoRef.current?.duration || 0 * 1000).toISOString().substr(14, 5)}</span>
            </div>
            
            <div className="relative h-1 w-full bg-white/20 rounded-full">
               <div className="absolute top-0 left-0 h-full bg-red-600 rounded-full" style={{width: `${progress}%`}} />
               <div className="absolute top-[-4px] h-3 w-3 bg-red-600 rounded-full shadow-lg" style={{left: `${progress}%`, marginLeft: '-6px'}} />
            </div>

            <div className="flex justify-end pt-2">
              <button onClick={toggleFullscreen}>
                {isFullscreen ? <Minimize size={20}/> : <Maximize size={20}/>}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. YT INFO SECTION */}
      {!isFullscreen && (
        <div className="flex-1 bg-black p-4 overflow-y-auto">
          <h2 className="text-lg font-bold leading-tight">{tutorial?.title}</h2>
          <p className="text-xs text-gray-400 mt-1">5.6k views • 7 days ago</p>
          
          <div className="flex items-center gap-3 my-4">
             <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-600 to-blue-500 flex items-center justify-center font-bold text-sm">I</div>
             <div className="flex-1">
                <p className="text-sm font-bold">Inventor Usman <span className="text-xs font-normal text-gray-400 ml-1">39.4k</span></p>
             </div>
             <button className="bg-white text-black px-4 py-1.5 rounded-full text-xs font-bold">Subscribe</button>
          </div>
          
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
             <button className="bg-white/10 px-4 py-2 rounded-full text-xs font-medium flex items-center gap-2 whitespace-nowrap">👍 322 | 👎</button>
             <button className="bg-white/10 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap">Share</button>
             <button className="bg-white/10 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap">Remix</button>
             <button className="bg-white/10 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap">Download</button>
          </div>

          <div className="mt-4 bg-[#272727] p-3 rounded-xl">
             <p className="text-xs font-bold">Comments <span className="text-gray-400 font-normal ml-1">36</span></p>
             <div className="flex items-center gap-2 mt-2">
                <div className="w-6 h-6 rounded-full bg-green-700 text-[10px] flex items-center justify-center">U</div>
                <p className="text-[11px] text-gray-200 line-clamp-1">Hey bro... can you please tell me your journey?</p>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TutorialPlayer;
