import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { collection, doc, updateDoc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import OrbitalLoader from "@/components/OrbitalLoader";
import AnimatedCounter from "@/components/AnimatedCounter";
import { toast } from "sonner";
import { 
  Users, Shield, BarChart3, BellRing, RefreshCw, ShoppingBag, 
  Search, Wallet, Bitcoin, Ban, X 
} from "lucide-react";

// --- Interfaces ---
interface UserEntry { uid: string; email: string; displayName: string; credits: number; planName: string; numericUid?: string; blocked?: boolean; }
interface PlanOrder { id: string; firebaseUid: string; name: string; email: string; plan: string; amount: number; screenshotUrl: string; status: string; createdAt: any; }
interface CryptoOrder { id: string; firebaseUid: string; name: string; email: string; plan: string; amount: number; coin: string; status: string; createdAt: any; }

const PLAN_CREDITS: Record<string, number> = { Pro: 500, Premium: 1200, Elite: 3500 };

const Admin: React.FC = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"stats" | "orders" | "crypto_orders" | "users" | "features">("stats");
  
  const [users, setUsers] = useState<UserEntry[]>([]);
  const [planOrders, setPlanOrders] = useState<PlanOrder[]>([]);
  const [cryptoOrders, setCryptoOrders] = useState<CryptoOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchUid, setSearchUid] = useState("");
  const [lightbox, setLightbox] = useState<string>("");

  // --- 1. SUPER FORCE PROMPT LOGIC ---
  const handleForcePrompt = async () => {
    try {
      const OneSignal = (await import("react-onesignal")).default;
      toast.info("Checking connection...");

      if (!OneSignal.Notifications.isPushSupported()) {
        return toast.error("Push notifications are not supported on this browser.");
      }

      // Slidedown prompt is less likely to be auto-blocked by Chrome
      toast.info("Triggering Slidedown...");
      await OneSignal.Slidedown.promptPush({ force: true });
      
      // Secondary check for native prompt
      setTimeout(async () => {
        const perm = OneSignal.Notifications.permission;
        if (perm === "default") {
          await OneSignal.Notifications.requestPermission();
        } else if (perm === "denied") {
          toast.error("Blocked! Please click the lock icon in the URL bar and reset permissions.");
        } else if (perm === "granted") {
          toast.success("Notifications already enabled!");
        }
      }, 1500);

    } catch (e) {
      console.error(e);
      toast.error("OneSignal trigger failed.");
    }
  };

  // --- 2. INITIALIZATION & LISTENERS ---
  useEffect(() => {
    if (!userData?.isAdmin) { navigate("/"); return; }

    const initOneSignal = async () => {
      try {
        const OneSignal = (await import("react-onesignal")).default;
        // Check if already inited to prevent multiple instances
        if (!(window as any).__oneSignalInited) {
          await OneSignal.init({
            appId: "470283b0-2f49-4a99-87d3-e4b3c3fd4760",
            allowLocalhostAsSecureOrigin: true,
            serviceWorkerPath: "OneSignalSDKWorker.js", // Direct root path
            serviceWorkerParam: { scope: "/" },
            notifyButton: { enable: true, position: "bottom-right" },
          });
          (window as any).__oneSignalInited = true;
        }
        if (userData?.uid) await OneSignal.login(userData.uid);
      } catch (e) {
        console.warn("OneSignal Initialization Error:", e);
      }
    };

    // Delay init to ensure browser is fully ready
    const timer = setTimeout(initOneSignal, 3000);

    // Firestore Listeners
    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => { 
      setUsers(snap.docs.map((d) => ({ uid: d.id, ...d.data() } as UserEntry))); 
    });
    const unsubOrders = onSnapshot(collection(db, "plan_orders"), (snap) => {
      setPlanOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() } as PlanOrder)));
    });
    const unsubCrypto = onSnapshot(collection(db, "crypto_orders"), (snap) => {
      setCryptoOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CryptoOrder)));
    });

    setLoading(false);
    return () => {
      clearTimeout(timer);
      unsubUsers(); unsubOrders(); unsubCrypto();
    };
  }, [userData, navigate]);

  const approveOrder = async (order: any, type: 'ep' | 'crypto') => {
    try {
      const coll = type === 'ep' ? "plan_orders" : "crypto_orders";
      const credits = PLAN_CREDITS[order.plan] || 0;
      const expiry = new Date(Date.now() + 30 * 86400000);
      
      await updateDoc(doc(db, "users", order.firebaseUid), { 
        planName: order.plan, 
        credits, 
        planExpiry: expiry 
      });
      await updateDoc(doc(db, coll, order.id), { status: "approved" });
      toast.success("Order Approved!");
    } catch (e: any) { toast.error(e.message); }
  };

  if (loading) return <OrbitalLoader />;

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 px-4 py-8 pb-24 font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
          <div>
            <h1 className="text-3xl font-black text-white tracking-tight">Admin Panel</h1>
            <p className="text-slate-500 text-sm">Managing SecretGPV Infrastructure</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {/* Critical Worker Test Link */}
            <a 
              href="https://secretgpv.vercel.app/OneSignalSDKWorker.js" 
              target="_blank" 
              rel="noreferrer"
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-2xl border border-slate-700 transition-all"
            >
              <Shield className="w-4 h-4" /> Check Worker
            </a>

            <button 
              onClick={handleForcePrompt}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-2xl transition-all shadow-lg shadow-blue-900/20"
            >
              <BellRing className="w-4 h-4" /> Fix Notifications
            </button>

            <button onClick={() => window.location.reload()} className="p-2 bg-slate-800 rounded-2xl border border-slate-700">
              <RefreshCw className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
          {[
            { id: "stats", label: "Stats", icon: <BarChart3 className="w-3 h-3" /> },
            { id: "orders", label: "EasyPaisa", icon: <Wallet className="w-3 h-3" /> },
            { id: "crypto_orders", label: "Crypto", icon: <Bitcoin className="w-3 h-3" /> },
            { id: "users", label: "Users", icon: <Users className="w-3 h-3" /> },
          ].map((t) => (
            <button 
              key={t.id} 
              onClick={() => setTab(t.id as any)} 
              className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-bold transition-all border ${tab === t.id ? "bg-green-500 border-green-400 text-white shadow-lg shadow-green-900/20" : "bg-slate-900 border-slate-800 text-slate-500 hover:bg-slate-800"}`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Content Section */}
        {tab === "stats" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-8 rounded-[2rem] bg-slate-900 border border-slate-800 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Users className="w-20 h-20 text-white" />
              </div>
              <p className="text-xs text-slate-500 uppercase font-black tracking-widest mb-2">Total Users</p>
              <h2 className="text-5xl font-black text-white italic"><AnimatedCounter value={users.length} /></h2>
            </div>

            <div className="p-8 rounded-[2rem] bg-slate-900 border border-slate-800 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <ShoppingBag className="w-20 h-20 text-white" />
              </div>
              <p className="text-xs text-slate-500 uppercase font-black tracking-widest mb-2">Total Sales</p>
              <h2 className="text-5xl font-black text-white italic"><AnimatedCounter value={planOrders.length + cryptoOrders.length} /></h2>
            </div>
          </div>
        )}

        {tab === "orders" && (
          <div className="space-y-4">
            {planOrders.length === 0 && <p className="text-center py-10 text-slate-600">No pending EasyPaisa orders.</p>}
            {planOrders.map((o) => (
              <div key={o.id} className="p-6 rounded-[2rem] bg-slate-900 border border-slate-800 flex flex-col md:flex-row items-center gap-6">
                <img 
                  src={o.screenshotUrl} 
                  alt="Receipt" 
                  onClick={() => setLightbox(o.screenshotUrl)}
                  className="w-24 h-24 object-cover rounded-2xl border border-slate-800 cursor-pointer hover:scale-105 transition-transform"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <h4 className="font-bold text-white">{o.name}</h4>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-black uppercase ${o.status === 'pending' ? 'bg-amber-500/10 text-amber-500' : 'bg-green-500 text-white'}`}>
                      {o.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mb-3">{o.email}</p>
                  <div className="flex gap-2">
                    <span className="bg-black/40 px-3 py-1 rounded-lg text-[10px] font-bold border border-slate-800">{o.plan} Plan</span>
                    <span className="bg-green-500/10 text-green-500 px-3 py-1 rounded-lg text-[10px] font-bold border border-green-500/20">PKR {o.amount}</span>
                  </div>
                </div>
                {o.status === "pending" && (
                  <button 
                    onClick={() => approveOrder(o, 'ep')}
                    className="w-full md:w-auto px-10 py-4 bg-green-600 hover:bg-green-500 text-white font-black rounded-2xl transition-all shadow-lg shadow-green-900/20"
                  >
                    APPROVE
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "users" && (
          <div className="space-y-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
              <input 
                type="text" 
                placeholder="Search users by UID or Email..."
                className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 text-sm focus:border-blue-500 outline-none transition-all"
                value={searchUid}
                onChange={(e) => setSearchUid(e.target.value)}
              />
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-[2rem] overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-800/50 text-[10px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-4">User Detail</th>
                    <th className="px-6 py-4">Current Plan</th>
                    <th className="px-6 py-4">Credits</th>
                    <th className="px-6 py-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {users.filter(u => u.email?.includes(searchUid) || u.numericUid?.includes(searchUid)).map(u => (
                    <tr key={u.uid} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-bold text-white text-sm">{u.displayName || "Anonymous"}</p>
                        <p className="text-[10px] text-slate-500 font-mono italic">{u.email}</p>
                      </td>
                      <td className="px-6 py-4 text-xs font-bold">{u.planName}</td>
                      <td className="px-6 py-4 text-xs font-black text-green-400">{u.credits}</td>
                      <td className="px-6 py-4">
                        <button className="p-2 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl">
                          <Ban className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* Lightbox for Screenshots */}
      {lightbox && (
        <div className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center p-4 backdrop-blur-md" onClick={() => setLightbox("")}>
          <img src={lightbox} alt="Full view" className="max-h-full max-w-full rounded-2xl shadow-2xl border border-slate-800 animate-in zoom-in-95 duration-200" />
          <button className="absolute top-10 right-10 p-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors">
            <X className="w-6 h-6 text-white" />
          </button>
        </div>
      )}
    </div>
  );
};

export default Admin;
          
