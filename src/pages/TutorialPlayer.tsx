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

  const startX = useRef(0);
  const startY = useRef(0);

  const lang = (search.get("lang") || localStorage.getItem("tutorial_lang") || "en") as "en" | "ur";

  // Fetch Data
  useEffect(() => {
    if (!id) return;
    setLoading(true);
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

  // Auto-hide controls logic
  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (showControls && playing) {
      timeout = setTimeout(() => setShowControls(false), 3000);
    }
    return () => clearTimeout(timeout);
  }, [showControls, playing]);

  // Update Progress Bar
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const p = (videoRef.current.currentTime / videoRef.current.duration) * 100;
      setProgress(p);
    }
  };

  // Fullscreen with Auto-Rotation
  const toggleFullscreen = async () => {
    if (!containerRef.current) return;

    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
        // YouTube Style: Rotate to landscape
        if (window.screen.orientation && "lock" in window.screen.orientation) {
          await (window.screen.orientation as any).lock("landscape").catch(() => {});
        }
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
        if (window.screen.orientation && "unlock" in window.screen.orientation) {
          window.screen.orientation.unlock();
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Listen for manual fullscreen exit (back button or swipe)
  useEffect(() => {
    const handleFsChange = () => {
      const isFs = !!document.fullscreenElement;
      setIsFullscreen(isFs);
      if (!isFs && window.screen.orientation) {
        window.screen.orientation.unlock();
      }
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  // Double Tap & Single Tap Logic
  const handleInteraction = (e: React.MouseEvent | React.TouchEvent) => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    const v = videoRef.current;
    if (!v) return;

    // Get X position for tap
    const rect = containerRef.current!.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as any).clientX;
    const x = clientX - rect.left;

    if (now - lastTap.current < DOUBLE_TAP_DELAY) {
      // Double Tap Action
      if (x < rect.width / 2) {
        v.currentTime -= 10; // Rewind
      } else {
        v.currentTime += 10; // Forward
      }
      setShowControls(true);
    } else {
      // Single Tap Action
      setShowControls(!showControls);
    }
    lastTap.current = now;
  };

  const togglePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setPlaying(true);
    } else {
      videoRef.current.pause();
      setPlaying(false);
    }
  };

  // Gesture Controls (Brightness & Volume)
  const handleTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!videoRef.current) return;
    const dy = startY.current - e.touches[0].clientY;
    const isRightSide = startX.current > window.innerWidth / 2;

    if (isRightSide) {
      let newVol = videoRef.current.volume + dy / 5000;
      videoRef.current.volume = Math.max(0, Math.min(1, newVol));
    } else {
      let newBright = brightness + dy / 5000;
      setBrightness(Math.max(0.3, Math.min(2, newBright)));
    }
  };

  if (loading) return <div className="h-screen bg-black flex items-center justify-center text-white">Loading...</div>;

  return (
    <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
      {/* HEADER */}
      {!isFullscreen && (
        <div className="p-4 flex items-center gap-4 bg-gradient-to-b from-black/80 to-transparent z-50">
          <button onClick={() => navigate(-1)}><ArrowLeft /></button>
          <h1 className="text-lg font-medium truncate">{tutorial?.title}</h1>
        </div>
      )}

      {/* PLAYER CONTAINER */}
      <div 
        ref={containerRef}
        className={`relative flex-1 flex items-center justify-center bg-black ${isFullscreen ? 'w-screen h-screen' : ''}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onClick={handleInteraction}
      >
        <video
          ref={videoRef}
          src={videoSrc}
          className="w-full max-h-full"
          style={{ filter: `brightness(${brightness})` }}
          playsInline
          autoPlay
          onTimeUpdate={handleTimeUpdate}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />

        {/* OVERLAY CONTROLS */}
        <div className={`absolute inset-0 bg-black/40 transition-opacity duration-300 flex flex-col justify-between p-6 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          
          <div className="flex-1 flex items-center justify-evenly">
            <button onClick={(e) => { e.stopPropagation(); videoRef.current!.currentTime -= 10; }}><RotateCcw size={32} /></button>
            <button 
              onClick={togglePlay}
              className="bg-white/20 p-6 rounded-full backdrop-blur-sm"
            >
              {playing ? <Pause size={40} fill="white" /> : <Play size={40} fill="white" />}
            </button>
            <button onClick={(e) => { e.stopPropagation(); videoRef.current!.currentTime += 10; }}><RotateCw size={32} /></button>
          </div>

          {/* BOTTOM BAR */}
          <div className="space-y-4" onClick={(e) => e.stopPropagation()}>
            {/* Progress Bar */}
            <div className="w-full h-1 bg-white/30 rounded-full overflow-hidden">
              <div className="h-full bg-red-600 transition-all" style={{ width: `${progress}%` }} />
            </div>

            <div className="flex justify-between items-center">
              <span className="text-xs">
                {videoRef.current ? Math.floor(videoRef.current.currentTime) : 0}s / {videoRef.current ? Math.floor(videoRef.current.duration) : 0}s
              </span>
              <button 
                onClick={toggleFullscreen}
                className="p-2 bg-white/10 rounded-full"
              >
                {isFullscreen ? <Minimize size={24} /> : <Maximize size={24} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TutorialPlayer;
