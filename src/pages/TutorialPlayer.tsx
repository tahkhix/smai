import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "@/lib/router-shim";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ArrowLeft } from "lucide-react";
import OrbitalLoader from "@/components/OrbitalLoader";

interface Tutorial {
  title: string;
  videoUrl: string;
}

const TutorialPlayer: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [tutorial, setTutorial] = useState<Tutorial | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    const unsub = onSnapshot(doc(db, "tutorials", id), (snap) => {
      if (snap.exists()) {
        setTutorial(snap.data() as Tutorial);
      } else {
        setNotFound(true);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [id]);

  if (loading) return <OrbitalLoader />;
  if (notFound)
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white">
        <div className="text-center">
          <p className="mb-4">Tutorial not found</p>
          <button
            onClick={() => navigate("/tutorials")}
            className="px-4 py-2 rounded-xl bg-white/10 text-sm"
          >
            ← Back to Tutorials
          </button>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-black flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <button
          onClick={() => navigate("/tutorials")}
          className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>
        <span className="text-sm font-semibold text-white truncate max-w-xs">
          {tutorial?.title}
        </span>
      </div>

      <div
        className="flex-1 flex items-center justify-center p-2"
        onContextMenu={(e) => e.preventDefault()}
      >
        {tutorial?.videoUrl && (
          <video
            src={tutorial.videoUrl}
            controls
            autoPlay
            playsInline
            controlsList="nodownload noremoteplayback noplaybackrate"
            disablePictureInPicture
            onContextMenu={(e) => e.preventDefault()}
            className="max-w-full max-h-full rounded-xl"
            style={{ outline: "none" }}
          />
        )}
      </div>
    </div>
  );
};

export default TutorialPlayer;
