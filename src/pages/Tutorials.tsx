import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "@/lib/router-shim";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ArrowLeft, PlayCircle } from "lucide-react";

interface Tutorial {
  id: string;
  title: string;
  thumbnail: string;
  videoUrl: string;
}

const Tutorials: React.FC = () => {
  const navigate = useNavigate();
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, "tutorials"), orderBy("createdAt", "desc")),
      (snap) => {
        setTutorials(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Tutorial)));
        setLoading(false);
      },
    );
    return () => unsub();
  }, []);

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <button
          onClick={() => navigate("/dashboard")}
          className="text-white/50 hover:text-white text-sm mb-6 inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold mb-2">Tutorials</h1>
        <p className="text-white/50 mb-8 text-sm">
          Learn how to use SecretGPV with our guided videos.
        </p>

        {loading ? (
          <p className="text-white/40 text-sm">Loading...</p>
        ) : tutorials.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white/5 border border-white/10 text-center">
            <PlayCircle className="w-12 h-12 text-white/30 mx-auto mb-3" />
            <p className="text-white/50">No tutorials available yet.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tutorials.map((t) => (
              <Link
                key={t.id}
                to={`/tutorials/${t.id}`}
                className="group rounded-2xl bg-white/5 border border-white/10 overflow-hidden hover:border-green-500/40 transition"
              >
                <div className="relative aspect-video bg-black/40 overflow-hidden">
                  {t.thumbnail ? (
                    <img
                      src={t.thumbnail}
                      alt={t.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <PlayCircle className="w-12 h-12 text-white/30" />
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition">
                    <PlayCircle className="w-16 h-16 text-white" />
                  </div>
                </div>
                <div className="p-4">
                  <p className="font-semibold text-sm">{t.title}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Tutorials;
