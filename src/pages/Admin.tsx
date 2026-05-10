import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { collection, doc, updateDoc, setDoc, serverTimestamp, onSnapshot, getDoc, addDoc, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { clearCloudNameCache } from "@/lib/cloudinary";
import OrbitalLoader from "@/components/OrbitalLoader";
import AnimatedCounter from "@/components/AnimatedCounter";
import { toast } from "sonner";
import { 
  Users, Shield, BarChart3, Clock, Megaphone, MessageSquare, Search, Send, 
  Inbox, ShoppingBag, Settings, Cloud, Video, Check, X, Trash2, Bitcoin, 
  Building2, Ban, UserCheck, Filter, Upload, QrCode, Star, Wallet, Sparkles, 
  Mail, Calendar, IdCard, BellRing, RefreshCw 
} from "lucide-react";
import { uploadToCloudinary } from "@/lib/cloudinary";

// --- Interfaces ---
interface UserEntry { uid: string; email: string; displayName: string; credits: number; planName: string; inviteCode: string; isAdmin: boolean; createdAt: any; numericUid?: string; blocked?: boolean; blockReason?: string; }
interface VaultEntry { id: string; ownerId: string; status: string; viewCount: number; }
interface CustomApp { id: string; uid: string; fullName: string; companyName: string; creditsRequired: number; gmail: string; description: string; joinDate: any; }
interface PlanOrder { id: string; uid: string; firebaseUid: string; name: string; email: string; plan: string; amount: number; easypaisaName: string; easypaisaNumber: string; screenshotUrl: string; status: string; createdAt: any; }
interface CryptoOrder { id: string; uid: string; firebaseUid: string; name: string; email: string; plan: string; amount: number; coin: string; network: string; walletAddress: string; txid: string; screenshotUrl: string; status: string; createdAt: any; }
interface BankOrder { id: string; uid: string; firebaseUid: string; name: string; email: string; plan: string; amount: number; senderName: string; receiptUrl?: string; screenshotUrl: string; status: string; createdAt: any; }
interface Tutorial { id: string; title: string; videoUrl?: string; videoUrlEn?: string; videoUrlUr?: string; thumbnail: string; createdAt: any; }

const PLAN_CREDITS: Record<string, number> = { Pro: 500, Premium: 1200, Elite: 3500 };
const PLAN_DAYS: Record<string, number> = { Pro: 30, Premium: 30, Elite: 30 };

// --- Helper Functions ---
const fmtDateTime = (ts: any) => {
  if (!ts) return { date: "-", time: "-", day: "-" };
  const d = ts.toDate ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : null;
  if (!d) return { date: "-", time: "-", day: "-" };
  const date = d.toLocaleDateString();
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true });
  const day = d.toLocaleDateString(undefined, { weekday: "long" });
  return { date, time, day };
};

const Admin: React.FC = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"stats" | "orders" | "crypto_orders" | "crypto_edit" | "bank_orders" | "bank_edit" | "users" | "announce" | "custom" | "features" | "inbox" | "payment" | "cloudinary" | "tutorials">("stats");
  
  const [users, setUsers] = useState<UserEntry[]>([]);
  const [vaults, setVaults] = useState<VaultEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [planOrders, setPlanOrders] = useState<PlanOrder[]>([]);
  const [cryptoOrders, setCryptoOrders] = useState<CryptoOrder[]>([]);
  const [bankOrders, setBankOrders] = useState<BankOrder[]>([]);
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);

  // Users Tab States
  const [searchUid, setSearchUid] = useState("");
  const [searchedUser, setSearchedUser] = useState<UserEntry | null>(null);

  // Settings
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);
  const [qrUrl, setQrUrl] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [coinName, setCoinName] = useState("USDT (TRC20)");
  const [lightbox, setLightbox] = useState<string>("");

  // --- Force Prompt Logic ---
  const handleForcePrompt = async () => {
    try {
      const OneSignal = (await import("react-onesignal")).default;
      toast.info("Requesting Permission...");
      await OneSignal.Notifications.requestPermission();
      const perm = OneSignal.Notifications.permission;
      if (perm === "granted") toast.success("Permission Granted!");
      else toast.error(`Status: ${perm}`);
    } catch (e) {
      toast.error("Failed to trigger prompt");
    }
  };

  // --- Real-time Listeners & Init ---
  useEffect(() => {
    if (!userData?.isAdmin) { navigate("/"); return; }

    // Delayed OneSignal Init to prevent browser block
    const initTimer = setTimeout(async () => {
      try {
        const OneSignal = (await import("react-onesignal")).default;
        if (!(window as any).__osInited) {
          await OneSignal.init({
            appId: "470283b0-2f49-4a99-87d3-e4b3c3fd4760",
            allowLocalhostAsSecureOrigin: true,
            notifyButton: { enable: true, position: "bottom-right" },
          });
          (window as any).__osInited = true;
        }
        if (userData?.uid) { await OneSignal.login(userData.uid); }
      } catch (e) { console.warn("OneSignal load error", e); }
    }, 2000);

    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => { setUsers(snap.docs.map((d) => ({ uid: d.id, ...d.data() } as UserEntry))); });
    const unsubVaults = onSnapshot(collection(db, "vaults"), (snap) => { setVaults(snap.docs.map((d) => ({ id: d.id, ...d.data() } as VaultEntry))); });
    const unsubOrders = onSnapshot(collection(db, "plan_orders"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as PlanOrder));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setPlanOrders(list);
    });
    const unsubCrypto = onSnapshot(collection(db, "crypto_orders"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as CryptoOrder));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setCryptoOrders(list);
    });
    const unsubBank = onSnapshot(collection(db, "bank_orders"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as BankOrder));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setBankOrders(list);
    });

    onSnapshot(doc(db, "settings", "maintenance"), (snap) => { setMaintenanceEnabled(!!snap.data()?.enabled); });
    onSnapshot(doc(db, "settings", "crypto"), (snap) => {
      if (snap.exists()) { const d = snap.data(); setCoinName(d.coinName || "USDT"); setWalletAddress(d.walletAddress || ""); setQrUrl(d.qrUrl || ""); }
    });

    setLoading(false);
    return () => { 
      clearTimeout(initTimer);
      unsubUsers(); unsubVaults(); unsubOrders(); unsubCrypto(); unsubBank(); 
    };
  }, [userData, navigate]);

  const approveOrder = async (order: any, type: 'ep' | 'crypto' | 'bank') => {
    try {
      const coll = type === 'ep' ? "plan_orders" : type === 'crypto' ? "crypto_orders" : "bank_orders";
      const credits = PLAN_CREDITS[order.plan] || 0;
      const expiry = new Date(Date.now() + 30 * 86400000);
      await updateDoc(doc(db, "users", order.firebaseUid), { planName: order.plan, planStatus: "active", credits, planStart: serverTimestamp(), planExpiry: expiry });
      await updateDoc(doc(db, coll, order.id), { status: "approved", reviewedAt: serverTimestamp() });
      toast.success("Payment Approved & Plan Activated!");
    } catch (e: any) { toast.error(e.message); }
  };

  const toggleBlockUser = async (u: UserEntry) => {
    try {
      await updateDoc(doc(db, "users", u.uid), { blocked: !u.blocked, blockedAt: !u.blocked ? serverTimestamp() : null });
      toast.success(u.blocked ? "Unblocked" : "Blocked");
    } catch (e: any) { toast.error(e.message); }
  };

  if (loading) return <OrbitalLoader />;

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 px-4 py-8 pb-24">
      <div className="max-w-6xl mx-auto">
        
        {/* Header with Debug Button */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
          <div>
            <h1 className="text-3xl font-black text-white tracking-tight">Admin System</h1>
            <p className="text-slate-500 text-sm">Managing SecretGPV Infrastructure</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={handleForcePrompt}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-2xl transition-all shadow-lg shadow-blue-900/20"
            >
              <BellRing className="w-4 h-4" /> Fix Notifications
            </button>
            <button onClick={() => window.location.reload()} className="p-2 bg-slate-800 rounded-2xl border border-slate-700">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
          {[
            { id: "stats", label: "Overview", icon: <BarChart3 className="w-3 h-3" /> },
            { id: "orders", label: "Easypaisa", icon: <Wallet className="w-3 h-3" /> },
            { id: "crypto_orders", label: "Crypto", icon: <Bitcoin className="w-3 h-3" /> },
            { id: "users", label: "Users", icon: <Users className="w-3 h-3" /> },
            { id: "features", label: "Settings", icon: <Settings className="w-3 h-3" /> },
          ].map((t) => (
            <button 
              key={t.id} 
              onClick={() => setTab(t.id as any)} 
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all border ${tab === t.id ? "bg-green-500 border-green-400 text-white shadow-lg shadow-green-900/20" : "bg-slate-900 border-slate-800 text-slate-500 hover:bg-slate-800"}`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        {tab === "stats" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800">
              <Users className="w-8 h-8 text-blue-400 mb-4" />
              <p className="text-xs text-slate-500 uppercase font-bold">Total Members</p>
              <p className="text-4xl font-black text-white"><AnimatedCounter value={users.length} /></p>
            </div>
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800">
              <ShoppingBag className="w-8 h-8 text-green-400 mb-4" />
              <p className="text-xs text-slate-500 uppercase font-bold">Total Orders</p>
              <p className="text-4xl font-black text-white"><AnimatedCounter value={planOrders.length + cryptoOrders.length} /></p>
            </div>
          </div>
        )}

        {tab === "orders" && (
          <div className="space-y-4">
            {planOrders.map((o) => (
              <div key={o.id} className="p-5 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row gap-6 items-center">
                <img src={o.screenshotUrl} onClick={() => setLightbox(o.screenshotUrl)} className="w-32 h-32 object-cover rounded-2xl cursor-pointer border border-slate-700" />
                <div className="flex-1">
                  <div className="flex justify-between">
                    <h3 className="font-bold text-lg">{o.name}</h3>
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${o.status === "pending" ? "bg-amber-500/10 text-amber-500" : "bg-green-500 text-white"}`}>{o.status}</span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-1">UID: {o.uid} | {fmtDateTime(o.createdAt).date}</p>
                  <div className="mt-4 flex gap-3">
                    <div className="px-3 py-1.5 rounded-xl bg-black/30 border border-slate-800 text-xs font-bold text-green-400">{o.plan} Plan</div>
                    <div className="px-3 py-1.5 rounded-xl bg-black/30 border border-slate-800 text-xs font-bold">PKR {o.amount}</div>
                  </div>
                </div>
                {o.status === "pending" && (
                  <button onClick={() => approveOrder(o, 'ep')} className="w-full md:w-auto px-8 py-3 bg-green-600 text-white font-bold rounded-2xl hover:bg-green-500 transition-all">Approve</button>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "users" && (
          <div className="space-y-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input 
                value={searchUid} 
                onChange={(e) => setSearchUid(e.target.value)} 
                placeholder="Search by UID or Email..." 
                className="w-full bg-slate-900 border border-slate-800 rounded-2xl pl-12 pr-4 py-4 text-sm outline-none focus:border-blue-500 transition-all"
              />
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-800/50 text-slate-400 font-bold uppercase">
                  <tr>
                    <th className="px-6 py-4">User</th>
                    <th className="px-6 py-4">Plan</th>
                    <th className="px-6 py-4">Credits</th>
                    <th className="px-6 py-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {users.filter(u => u.email?.includes(searchUid) || u.numericUid?.includes(searchUid)).slice(0, 20).map(u => (
                    <tr key={u.uid} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-white">{u.displayName || "User"}</div>
                        <div className="text-[10px] text-slate-500">{u.email}</div>
                      </td>
                      <td className="px-6 py-4"><span className="px-2 py-1 rounded-lg bg-slate-800 font-bold">{u.planName}</span></td>
                      <td className="px-6 py-4 font-bold text-green-400">{u.credits}</td>
                      <td className="px-6 py-4">
                        <button onClick={() => toggleBlockUser(u)} className={`p-2 rounded-xl border ${u.blocked ? "bg-green-500/10 border-green-500 text-green-500" : "bg-red-500/10 border-red-500 text-red-500"}`}>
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

        {tab === "features" && (
          <div className="max-w-md space-y-6">
            <div className={`p-6 rounded-3xl border transition-all ${maintenanceEnabled ? "bg-red-500/10 border-red-500/30" : "bg-slate-900 border-slate-800"}`}>
              <h3 className="font-black mb-1">Maintenance Mode</h3>
              <p className="text-xs text-slate-500 mb-6">Locks the platform for all non-admin users.</p>
              <button 
                onClick={async () => {
                  setMaintenanceSaving(true);
                  await updateDoc(doc(db, "settings", "maintenance"), { enabled: !maintenanceEnabled });
                  setMaintenanceSaving(false);
                }} 
                className={`w-full py-3 rounded-2xl font-bold text-xs ${maintenanceEnabled ? "bg-red-500 text-white" : "bg-slate-800 text-slate-400"}`}
              >
                {maintenanceSaving ? "Updating..." : maintenanceEnabled ? "Disable Maintenance" : "Enable Maintenance"}
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Image Lightbox */}
      {lightbox && (
        <div className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center p-4" onClick={() => setLightbox("")}>
          <img src={lightbox} className="max-h-full max-w-full rounded-2xl shadow-2xl" />
          <X className="absolute top-6 right-6 w-8 h-8 text-white cursor-pointer" />
        </div>
      )}
    </div>
  );
};

export default Admin;
             
