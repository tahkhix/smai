import React, { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ArrowLeft, Play, Pause } from "lucide-react";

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
  const [showRotateHint, setShowRotateHint] = useState(false);

  const lang = (search.get("lang") ||
    localStorage.getItem("tutorial_lang") ||
    "en") as "en" | "ur";

  // Fetch video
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

  // ✅ FIXED: SAFE FULLSCREEN ROTATION (NO CHROME ROTATE BUG)
  useEffect(() => {
    const handleOrientation = async () => {
      const video = videoRef.current;
      if (!video) return;

      const isLandscape = window.innerHeight < window.innerWidth;

      try {
        if (isLandscape) {
          // ENTER fullscreen ONLY video
          if (video.requestFullscreen && !document.fullscreenElement) {
            await video.requestFullscreen();
          }

          video.style.objectFit = "cover";
          video.style.width = "100vw";
          video.style.height = "100vh";

          setShowRotateHint(false);
        } else {
          // EXIT fullscreen safely
          if (document.fullscreenElement) {
            await document.exitFullscreen();
          }

          video.style.objectFit = "contain";
          video.style.width = "100%";
          video.style.height = "auto";
        }
      } catch (e) {
        console.log("Fullscreen error:", e);
      }
    };

    window.addEventListener("resize", handleOrientation);
    handleOrientation();

    return () => window.removeEventListener("resize", handleOrientation);
  }, []);

  // FIX: BACK BUTTON / FULLSCREEN RESET ISSUE
  useEffect(() => {
    const onFullScreenChange = () => {
      if (!document.fullscreenElement) {
        // reset UI safely
        if (videoRef.current) {
          videoRef.current.style.width = "100%";
          videoRef.current.style.height = "auto";
          videoRef.current.style.objectFit = "contain";
        }
      }
    };

    document.addEventListener("fullscreenchange", onFullScreenChange);

    return () =>
      document.removeEventListener("fullscreenchange", onFullScreenChange);
  }, []);

  // rotate hint (ONLY portrait)
  useEffect(() => {
    const isPortrait = window.innerHeight > window.innerWidth;

    if (isPortrait) {
      setShowRotateHint(true);

      const t = setTimeout(() => {
        setShowRotateHint(false);
      }, 1200);

      return () => clearTimeout(t);
    }
  }, [videoSrc]);

  // controls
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
            className="relative w-full flex items-center justify-center"
            onClick={handleClick}
          >
            
            {/* VIDEO */}
            <video
              ref={videoRef}
              src={videoSrc}
              className="w-full bg-black"
              playsInline
              controlsList="nodownload noplaybackrate noremoteplayback"
              disablePictureInPicture
            />

            {/* ROTATE ANIMATION (FIXED REAL UI) */}
            {showRotateHint && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-50">
                <div className="flex flex-col items-center animate-fadeInScale">
                  
                  <div className="w-16 h-28 border-2 border-white/40 rounded-2xl flex items-center justify-center relative">
                    <div className="w-10 h-18 bg-white/10 rounded-lg animate-spin"></div>
                  </div>

                  <p className="text-sm text-white/70 mt-3">
                    Rotate your device for full screen
                  </p>
                </div>
              </div>
            )}

            {/* CONTROLS */}
            {showControls && (
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                <button
                  className="bg-white/20 p-4 rounded-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePlay();
                  }}
                >
                  {playing ? <Pause /> : <Play />}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TutorialPlayer;
