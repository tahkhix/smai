import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Play, ArrowLeft } from "lucide-react";

interface Tutorial {
  id: string;
  title: string;
  videoUrl: string;
  thumbnail: string;
}

const Tutorials: React.FC = () => {
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, "tutorials"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setTutorials(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Tutorial)));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-6">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => navigate("/dashboard")} className="text-white/50 hover:text-white text-sm flex items-center gap-2 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>
        <h1 className="text-2xl font-bold mb-1">Tutorials</h1>
        <p className="text-white/50 text-sm mb-6">Learn how to use SecretGPV</p>

        {loading && <p className="text-white/40 text-sm">Loading...</p>}
        {!loading && tutorials.length === 0 && (
          <div className="p-8 rounded-2xl bg-white/5 border border-white/10 text-center">
            <p className="text-white/50">No tutorials yet. Check back soon!</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tutorials.map((t) => (
            <Link
              key={t.id}
              to={`/tutorials/${t.id}`}
              className="group rounded-2xl overflow-hidden bg-white/5 border border-white/10 hover:border-green-500/50 transition"
            >
              <div className="relative aspect-video bg-black/40 overflow-hidden">
                {t.thumbnail ? (
                  <img src={t.thumbnail} alt={t.title} className="w-full h-full object-cover group-hover:scale-105 transition" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/20">No thumbnail</div>
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition">
                  <div className="w-14 h-14 rounded-full bg-green-500 flex items-center justify-center">
                    <Play className="w-6 h-6 text-white fill-white ml-1" />
                  </div>
                </div>
              </div>
              <div className="p-3">
                <p className="font-semibold text-sm line-clamp-2">{t.title}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Tutorials;
