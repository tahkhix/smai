import React, { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ArrowLeft, Play, Pause, Maximize, Minimize } from "lucide-react";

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

  const [tutorial, setTutorial] = useState<TutorialDoc | null>(null);
  const [loading, setLoading] = useState(true);

  const [playing, setPlaying] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [brightness, setBrightness] = useState(1);

  const startX = useRef(0);
  const startY = useRef(0);

  const lang = (search.get("lang") ||
    localStorage.getItem("tutorial_lang") ||
    "en") as "en" | "ur";

  // Fetch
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

  // autoplay
  useEffect(() => {
    videoRef.current?.play().catch(() => {});
  }, [videoSrc]);

  // fullscreen toggle
  const toggleFullscreen = async () => {
    const container = containerRef.current;
    if (!container) return;

    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (e) {}
  };

  // detect exit
  useEffect(() => {
    const handleChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };

    document.addEventListener("fullscreenchange", handleChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleChange);
  }, []);

  // play/pause
  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;

    if (v.paused) {
      v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const handleClick = () => {
    setShowControls(true);
    togglePlay();
  };

  // 🎯 TOUCH GESTURES
  const handleTouchStart = (e: any) => {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: any) => {
    if (!videoRef.current) return;

    const dy = startY.current - e.touches[0].clientY;
    const isRightSide = startX.current > window.innerWidth / 2;

    if (isRightSide) {
      // 🔊 Volume
      let newVol = videoRef.current.volume + dy / 300;
      newVol = Math.max(0, Math.min(1, newVol));
      videoRef.current.volume = newVol;
    } else {
      // ☀️ Brightness
      let newBrightness = brightness + dy / 300;
      newBrightness = Math.max(0.3, Math.min(2, newBrightness));
      setBrightness(newBrightness);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      
      {/* HEADER */}
      <div className="fixed top-0 left-0 right-0 flex justify-between p-3 bg-black/40 z-50">
        <button onClick={() => navigate("/tutorials")}>
          <ArrowLeft />
        </button>
        <span className="text-sm">{tutorial?.title}</span>
        <div />
      </div>

      {/* PLAYER */}
      <div className="flex-1 flex items-center justify-center pt-14">
        {loading ? (
          <p>Loading...</p>
        ) : (
          <div
            ref={containerRef}
            className="relative w-full max-w-5xl bg-black"
            onClick={handleClick}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
          >
            <video
              ref={videoRef}
              src={videoSrc}
              className="w-full bg-black"
              style={{ filter: `brightness(${brightness})` }}
              playsInline
              controlsList="nodownload noplaybackrate noremoteplayback"
              disablePictureInPicture
            />

            {/* CONTROLS */}
            {showControls && (
              <div className="absolute inset-0 bg-black/30 flex flex-col justify-between p-4">
                
                {/* Center Play */}
                <div className="flex-1 flex items-center justify-center">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePlay();
                    }}
                    className="bg-white/20 p-4 rounded-full"
                  >
                    {playing ? <Pause /> : <Play />}
                  </button>
                </div>

                {/* Bottom Controls */}
                <div className="flex justify-between items-center">
                  
                  {/* Fullscreen */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFullscreen();
                    }}
                    className="bg-white/20 p-2 rounded-lg"
                  >
                    {isFullscreen ? <Minimize /> : <Maximize />}
                  </button>

                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TutorialPlayer;
