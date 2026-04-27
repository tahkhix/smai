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

const formatTime = (t: number) => {
  if (!t) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
};

const TutorialPlayer: React.FC = () => {
  const { id } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();

  const videoRef = useRef<HTMLVideoElement>(null);

  const [tutorial, setTutorial] = useState<TutorialDoc | null>(null);
  const [loading, setLoading] = useState(true);

  const [playing, setPlaying] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffering, setBuffering] = useState(true);

  const [volume, setVolume] = useState(1);

  const lang = (search.get("lang") ||
    localStorage.getItem("tutorial_lang") ||
    "en") as "en" | "ur";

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
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  }, [videoSrc]);

  // fullscreen on rotate
  useEffect(() => {
    const fn = () => {
      const v = videoRef.current;
      if (!v) return;
      if (window.innerWidth > window.innerHeight) {
        v.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    };
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);

  // update progress
  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    setProgress(v.currentTime);
    setDuration(v.duration || 0);
  };

  // buffering
  const handleWaiting = () => setBuffering(true);
  const handlePlaying = () => setBuffering(false);

  // play pause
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

  // seek
  const handleSeek = (e: any) => {
    const val = Number(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = val;
      setProgress(val);
    }
  };

  // auto hide controls
  useEffect(() => {
    if (!showControls) return;
    const t = setTimeout(() => setShowControls(false), 3000);
    return () => clearTimeout(t);
  }, [showControls]);

  // gestures
  const startX = useRef(0);

  const handleTouchStart = (e: any) => {
    startX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: any) => {
    const dx = e.touches[0].clientX - startX.current;

    if (!videoRef.current) return;

    // right side = volume
    if (startX.current > window.innerWidth / 2) {
      let newVol = volume + dx / 300;
      newVol = Math.max(0, Math.min(1, newVol));
      videoRef.current.volume = newVol;
      setVolume(newVol);
    }
  };

  // double tap + tap
  const handleClick = (e: any) => {
    const v = videoRef.current;
    if (!v) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;

    if (e.detail === 2) {
      if (x < rect.width / 3) v.currentTime -= 10;
      else if (x > (rect.width * 2) / 3) v.currentTime += 10;
    } else {
      setShowControls(true);
      togglePlay();
    }
  };

  // PiP
  const enablePiP = async () => {
    const v = videoRef.current;
    if (!v) return;
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture();
    } else {
      v.requestPictureInPicture?.();
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* header */}
      <div className="fixed top-0 left-0 right-0 p-3 flex justify-between bg-black/40 z-50">
        <button onClick={() => navigate("/tutorials")}>
          <ArrowLeft />
        </button>
        <span className="text-sm">{tutorial?.title}</span>
        <button onClick={enablePiP}>📺</button>
      </div>

      {/* player */}
      <div className="flex-1 flex items-center justify-center pt-14">
        {loading ? (
          <p>Loading...</p>
        ) : (
          <div
            className="relative w-full max-w-5xl"
            onClick={handleClick}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
          >
            <video
              ref={videoRef}
              src={videoSrc}
              className="w-full max-h-[80vh] bg-black"
              onTimeUpdate={handleTimeUpdate}
              onWaiting={handleWaiting}
              onPlaying={handlePlaying}
              playsInline
            />

            {/* loader */}
            {buffering && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                <div className="animate-spin w-10 h-10 border-4 border-white border-t-transparent rounded-full"></div>
              </div>
            )}

            {/* controls */}
            {showControls && (
              <div className="absolute inset-0 bg-black/40 flex flex-col justify-between p-4">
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

                <div>
                  <input
                    type="range"
                    min={0}
                    max={duration}
                    value={progress}
                    onChange={handleSeek}
                    className="w-full"
                  />

                  <div className="flex justify-between text-xs mt-1">
                    <span>{formatTime(progress)}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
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
