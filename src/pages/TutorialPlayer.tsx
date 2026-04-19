import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ArrowLeft } from "lucide-react";

const TutorialPlayer: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tutorial, setTutorial] = useState<{ title: string; videoUrl: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getDoc(doc(db, "tutorials", id))
      .then((snap) => {
        if (snap.exists()) setTutorial(snap.data() as any);
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();
    document.addEventListener("contextmenu", prevent);
    return () => document.removeEventListener("contextmenu", prevent);
  }, []);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <button
          onClick={() => navigate("/tutorials")}
          className="flex items-center gap-2 text-white/70 hover:text-white text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>
        {tutorial && <p className="text-sm font-semibold truncate ml-3">{tutorial.title}</p>}
        <div className="w-20" />
      </div>

      <div className="flex-1 flex items-center justify-center p-2">
        {loading && <p className="text-white/40">Loading...</p>}
        {!loading && !tutorial && <p className="text-white/40">Tutorial not found.</p>}
        {tutorial && (
          <video
            src={tutorial.videoUrl}
            controls
            autoPlay
            controlsList="nodownload noremoteplayback noplaybackrate"
            disablePictureInPicture
            onContextMenu={(e) => e.preventDefault()}
            className="max-h-full max-w-full rounded-xl"
            style={{ width: "100%", height: "auto" }}
          />
        )}
      </div>
    </div>
  );
};

export default TutorialPlayer;
