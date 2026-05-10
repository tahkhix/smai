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
  Mail, Calendar, IdCard 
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
type FilterRange = "all" | "today" | "yesterday" | "7days" | "custom";
const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

const filterByRange = <T extends { createdAt: any }>(items: T[], range: FilterRange, customFrom?: string, customTo?: string): T[] => {
  if (range === "all") return items;
  const now = new Date();
  let from = new Date(0), to = new Date(8640000000000000);
  if (range === "today") { from = startOfDay(now); }
  else if (range === "yesterday") { const y = new Date(now); y.setDate(y.getDate() - 1); from = startOfDay(y); to = startOfDay(now); }
  else if (range === "7days") { const s = new Date(now); s.setDate(s.getDate() - 7); from = s; }
  else if (range === "custom") {
    if (customFrom) from = new Date(customFrom);
    if (customTo) { to = new Date(customTo); to.setHours(23, 59, 59, 999); }
  }
  return items.filter((it) => {
    const t = it.createdAt?.toDate?.() || (it.createdAt?.seconds ? new Date(it.createdAt.seconds * 1000) : null);
    return t && t >= from && t <= to;
  });
};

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
  const [applications, setApplications] = useState<CustomApp[]>([]);
  const [planOrders, setPlanOrders] = useState<PlanOrder[]>([]);
  const [cryptoOrders, setCryptoOrders] = useState<CryptoOrder[]>([]);
  const [bankOrders, setBankOrders] = useState<BankOrder[]>([]);
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);

  // State Management for Filters
  const [orderFilter, setOrderFilter] = useState<FilterRange>("all");
  const [orderFromDate, setOrderFromDate] = useState("");
  const [orderToDate, setOrderToDate] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [orderUidFilter, setOrderUidFilter] = useState("");
  const [appUidFilter, setAppUidFilter] = useState("");

  // Users Tab States
  const [searchUid, setSearchUid] = useState("");
  const [searchedUser, setSearchedUser] = useState<UserEntry | null>(null);
  const [customCredits, setCustomCredits] = useState("");
  const [activatingCustom, setActivatingCustom] = useState(false);

  // Form States
  const [coinName, setCoinName] = useState("USDT (TRC20)");
  const [walletAddress, setWalletAddress] = useState("");
  const [networkType, setNetworkType] = useState("TRC20");
  const [qrUrl, setQrUrl] = useState("");
  const [cryptoSaving, setCryptoSaving] = useState(false);
  const [qrUploading, setQrUploading] = useState(false);
  const [bankEnabled, setBankEnabled] = useState(true);
  const [bankHolder, setBankHolder] = useState("");
  const [bankIban, setBankIban] = useState("");
  const [bankSwift, setBankSwift] = useState("");
  const [bankSaving, setBankSaving] = useState(false);
  const [lightbox, setLightbox] = useState<string>("");

  // Settings & Toggles
  const [annEnabled, setAnnEnabled] = useState(false);
  const [annText, setAnnText] = useState("");
  const [annUrl, setAnnUrl] = useState("");
  const [annSaving, setAnnSaving] = useState(false);
  const [cpStep, setCpStep] = useState(1);
  const [cpUid, setCpUid] = useState("");
  const [cpUser, setCpUser] = useState<UserEntry | null>(null);
  const [cpCredits, setCpCredits] = useState("");
  const [cpMessage, setCpMessage] = useState("");
  const [cpVerify, setCpVerify] = useState(false);
  const [cpSending, setCpSending] = useState(false);
  const [secretMsgEnabled, setSecretMsgEnabled] = useState(true);
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);
  const [featureSaving, setFeatureSaving] = useState(false);
  const [recvName, setRecvName] = useState("");
  const [recvNumber, setRecvNumber] = useState("");
  const [paySaving, setPaySaving] = useState(false);
  const [cloudName, setCloudName] = useState("");
  const [cloudSaving, setCloudSaving] = useState(false);
  const [tTitle, setTTitle] = useState("");
  const [tThumb, setTThumb] = useState("");
  const [tVideoEn, setTVideoEn] = useState("");
  const [tVideoUr, setTVideoUr] = useState("");
  const [tSaving, setTSaving] = useState(false);

  // --- Real-time Listeners & Init ---
  useEffect(() => {
    if (!userData?.isAdmin) { navigate("/"); return; }

    // OneSignal Implementation
    (async () => {
      try {
        const OneSignal = (await import("react-onesignal")).default;
        if (!(window as any).__osInited) {
          await OneSignal.init({
            appId: "470283b0-2f49-4a99-87d3-e4b3c3fd4760",
            allowLocalhostAsSecureOrigin: true,
            notifyButton: { enable: true },
          });
          (window as any).__osInited = true;
        }
        const permission = await OneSignal.Notifications.permission;
        if (permission !== "granted") { await OneSignal.Slidedown.promptPush(); }
        if (userData?.uid) { await OneSignal.login(userData.uid); }
      } catch (e) { console.warn("OneSignal failed", e); }
    })();

    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => { setUsers(snap.docs.map((d) => ({ uid: d.id, ...d.data() } as UserEntry))); });
    const unsubVaults = onSnapshot(collection(db, "vaults"), (snap) => { setVaults(snap.docs.map((d) => ({ id: d.id, ...d.data() } as VaultEntry))); });
    const unsubApps = onSnapshot(collection(db, "custom_plan_applications"), (snap) => { setApplications(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CustomApp))); });
    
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

    const unsubTuts = onSnapshot(collection(db, "tutorials"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Tutorial));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setTutorials(list);
    });

    // Static Fetching
    getDoc(doc(db, "settings", "announcement")).then((snap) => { if (snap.exists()) { const d = snap.data(); setAnnEnabled(d.enabled || false); setAnnText(d.text || ""); setAnnUrl(d.url || ""); } });
    getDoc(doc(db, "settings", "features")).then((snap) => { if (snap.exists()) { setSecretMsgEnabled(snap.data().secretMessageEnabled !== false); } });
    onSnapshot(doc(db, "settings", "maintenance"), (snap) => { setMaintenanceEnabled(!!snap.data()?.enabled); });
    getDoc(doc(db, "settings", "payment")).then((snap) => { if (snap.exists()) { const d = snap.data(); setRecvName(d.receiverName || ""); setRecvNumber(d.receiverNumber || ""); } });
    getDoc(doc(db, "settings", "cloudinary")).then((snap) => { if (snap.exists()) { setCloudName(snap.data().cloudName || ""); } });
    
    onSnapshot(doc(db, "settings", "crypto"), (snap) => {
      if (snap.exists()) { const d = snap.data(); setCoinName(d.coinName || "USDT (TRC20)"); setWalletAddress(d.walletAddress || ""); setNetworkType(d.network || "TRC20"); setQrUrl(d.qrUrl || ""); }
    });

    onSnapshot(doc(db, "settings", "bank"), (snap) => {
      if (snap.exists()) { const d = snap.data(); setBankEnabled(d.enabled !== false); setBankHolder(d.holderName || ""); setBankIban(d.iban || ""); setBankSwift(d.swift || ""); }
    });

    setLoading(false);
    return () => { unsubUsers(); unsubVaults(); unsubApps(); unsubOrders(); unsubCrypto(); unsubBank(); unsubTuts(); };
  }, [userData, navigate]);

  // --- Handlers ---
  const saveAnnouncement = async () => { setAnnSaving(true); try { await setDoc(doc(db, "settings", "announcement"), { enabled: annEnabled, text: annText, url: annUrl || null, updatedAt: serverTimestamp() }); toast.success("Saved!"); } catch { toast.error("Failed"); } setAnnSaving(false); };
  
  const saveFeatures = async () => { setFeatureSaving(true); try { await setDoc(doc(db, "settings", "features"), { secretMessageEnabled: secretMsgEnabled }, { merge: true }); toast.success("Saved!"); } catch { toast.error("Failed"); } setFeatureSaving(false); };

  const toggleMaintenance = async (enabled: boolean) => {
    setMaintenanceSaving(true);
    try {
      await setDoc(doc(db, "settings", "maintenance"), { enabled, updatedAt: serverTimestamp() }, { merge: true });
      toast.success(enabled ? "🔒 Working Mode ON" : "✅ Working Mode OFF");
    } catch { toast.error("Failed"); }
    setMaintenanceSaving(false);
  };

  const approveOrder = async (order: PlanOrder) => {
    try {
      const days = PLAN_DAYS[order.plan] || 30;
      const credits = PLAN_CREDITS[order.plan] || 0;
      const expiry = new Date(Date.now() + days * 86400000);
      await updateDoc(doc(db, "users", order.firebaseUid), { planName: order.plan, planStatus: "active", credits, planStart: serverTimestamp(), planExpiry: expiry });
      await updateDoc(doc(db, "plan_orders", order.id), { status: "approved", reviewedAt: serverTimestamp() });
      await addDoc(collection(db, "admin_messages"), { user_uid: order.uid, message: `🎉 Congratulations ${order.name}! Your ${order.plan} Plan is active.`, is_seen: false, verify_enabled: false, credits: 0, timestamp: serverTimestamp() });
      toast.success("Approved!");
    } catch (e: any) { toast.error(e.message); }
  };

  const approveGenericOrder = async (coll: "crypto_orders" | "bank_orders", order: any) => {
    try {
      const days = PLAN_DAYS[order.plan] || 30;
      const credits = PLAN_CREDITS[order.plan] || 0;
      const expiry = new Date(Date.now() + days * 86400000);
      await updateDoc(doc(db, "users", order.firebaseUid), { planName: order.plan, planStatus: "active", credits, planStart: serverTimestamp(), planExpiry: expiry });
      await updateDoc(doc(db, coll, order.id), { status: "approved", reviewedAt: serverTimestamp() });
      toast.success("Payment Approved");
    } catch (e: any) { toast.error(e.message); }
  };

  const toggleBlockUser = async (firebaseUid: string, currentlyBlocked: boolean, reason?: string) => {
    try {
      await updateDoc(doc(db, "users", firebaseUid), { blocked: !currentlyBlocked, blockReason: !currentlyBlocked ? (reason || "Violation of terms") : "", blockedAt: !currentlyBlocked ? serverTimestamp() : null });
      toast.success(currentlyBlocked ? "Unblocked" : "🚫 Blocked");
    } catch (e: any) { toast.error(e.message); }
  };

  const findUserByUid = () => {
    const q = searchUid.trim();
    const u = users.find((x) => x.numericUid === q || x.uid === q || x.email?.toLowerCase() === q.toLowerCase());
    if (!u) return toast.error("Not found");
    setSearchedUser(u);
  };

  const saveCryptoSettings = async () => {
    setCryptoSaving(true);
    try {
      await setDoc(doc(db, "settings", "crypto"), { coinName, walletAddress, network: networkType, qrUrl, updatedAt: serverTimestamp() }, { merge: true });
      toast.success("Crypto updated");
    } catch { toast.error("Failed"); }
    setCryptoSaving(false);
  };

  const onQrFile = async (f: File | null) => {
    if (!f) return;
    setQrUploading(true);
    try {
      const url = await uploadToCloudinary(f);
      setQrUrl(url);
      toast.success("QR Uploaded");
    } catch (e: any) { toast.error("Upload failed"); }
    setQrUploading(false);
  };

  if (loading) return <OrbitalLoader />;

  // --- Statistics ---
  const pendingOrders = planOrders.filter(o => o.status === "pending").length;
  const pendingCrypto = cryptoOrders.filter(o => o.status === "pending").length;
  const pendingBank = bankOrders.filter(o => o.status === "pending").length;

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-8 pb-20">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight">Admin Dashboard</h1>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-white/60">
            <Clock className="w-3 h-3" /> {new Date().toLocaleDateString()}
          </div>
        </div>

        {/* Custom Glass Tabs */}
        <div className="flex gap-2 mb-8 flex-wrap overflow-x-auto pb-2 scrollbar-hide">
          {[
            { id: "stats", label: "Overview", icon: <BarChart3 className="w-3 h-3" /> },
            { id: "orders", label: `Easypaisa ${pendingOrders > 0 ? `(${pendingOrders})` : ""}`, icon: <Wallet className="w-3 h-3" /> },
            { id: "crypto_orders", label: `Crypto ${pendingCrypto > 0 ? `(${pendingCrypto})` : ""}`, icon: <Bitcoin className="w-3 h-3" /> },
            { id: "bank_orders", label: `Bank ${pendingBank > 0 ? `(${pendingBank})` : ""}`, icon: <Building2 className="w-3 h-3" /> },
            { id: "users", label: "User Management", icon: <Users className="w-3 h-3" /> },
            { id: "tutorials", label: "Tutorials", icon: <Video className="w-3 h-3" /> },
            { id: "features", label: "Controls", icon: <Settings className="w-3 h-3" /> },
            { id: "inbox", label: "Apps", icon: <Inbox className="w-3 h-3" /> }
          ].map((t) => (
            <button 
              key={t.id} 
              onClick={() => setTab(t.id as any)} 
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all duration-300 border ${tab === t.id ? "bg-green-500 border-green-400 text-white shadow-[0_0_20px_rgba(34,197,94,0.3)]" : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10"}`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Tab Sections */}
        {tab === "stats" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-500/20 to-transparent border border-white/10 backdrop-blur-xl">
                <Users className="w-8 h-8 text-emerald-400 mb-4" />
                <p className="text-xs text-white/50 uppercase tracking-widest font-bold">Total Members</p>
                <p className="text-4xl font-black mt-1"><AnimatedCounter value={users.length} /></p>
              </div>
              <div className="p-6 rounded-3xl bg-gradient-to-br from-blue-500/20 to-transparent border border-white/10 backdrop-blur-xl">
                <ShoppingBag className="w-8 h-8 text-blue-400 mb-4" />
                <p className="text-xs text-white/50 uppercase tracking-widest font-bold">Total Sales</p>
                <p className="text-4xl font-black mt-1"><AnimatedCounter value={planOrders.length + cryptoOrders.length + bankOrders.length} /></p>
              </div>
              <div className="p-6 rounded-3xl bg-gradient-to-br from-purple-500/20 to-transparent border border-white/10 backdrop-blur-xl">
                <Shield className="w-8 h-8 text-purple-400 mb-4" />
                <p className="text-xs text-white/50 uppercase tracking-widest font-bold">Vaults Created</p>
                <p className="text-4xl font-black mt-1"><AnimatedCounter value={vaults.length} /></p>
              </div>
              <div className="p-6 rounded-3xl bg-gradient-to-br from-amber-500/20 to-transparent border border-white/10 backdrop-blur-xl">
                <Clock className="w-8 h-8 text-amber-400 mb-4" />
                <p className="text-xs text-white/50 uppercase tracking-widest font-bold">New Today</p>
                <p className="text-4xl font-black mt-1"><AnimatedCounter value={users.filter(u => (u.createdAt?.seconds || 0) * 1000 > Date.now() - 86400000).length} /></p>
              </div>
            </div>
          </div>
        )}

        {/* Easypaisa Orders */}
        {tab === "orders" && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 bg-white/5 p-4 rounded-3xl border border-white/10 mb-6">
              <Filter className="w-4 h-4 text-white/30" />
              <div className="flex gap-2">
                {(["all", "pending", "approved", "rejected"] as const).map(s => (
                  <button key={s} onClick={() => setOrderStatusFilter(s)} className={`px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition ${orderStatusFilter === s ? "bg-white text-black" : "bg-white/5 text-white/40"}`}>{s}</button>
                ))}
              </div>
            </div>
            {planOrders.filter(o => orderStatusFilter === "all" || o.status === orderStatusFilter).map((o) => (
              <div key={o.id} className="group relative p-5 rounded-3xl bg-white/5 border border-white/10 hover:border-green-500/50 transition-all duration-300">
                <div className="flex flex-col md:flex-row gap-6">
                  <div className="relative h-40 w-full md:w-40 flex-shrink-0">
                    <img src={o.screenshotUrl} onClick={() => setLightbox(o.screenshotUrl)} className="h-full w-full object-cover rounded-2xl cursor-zoom-in border border-white/10 group-hover:scale-105 transition-transform" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-xl font-bold">{o.name}</h3>
                        <p className="text-xs text-white/40 font-mono">UID: {o.uid} • {fmtDateTime(o.createdAt).date}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${o.status === "pending" ? "bg-amber-500 text-black" : "bg-green-500 text-white"}`}>{o.status}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 rounded-2xl bg-black/20 border border-white/5">
                        <p className="text-[10px] text-white/40 uppercase">Plan</p>
                        <p className="text-sm font-bold text-green-400">{o.plan}</p>
                      </div>
                      <div className="p-3 rounded-2xl bg-black/20 border border-white/5">
                        <p className="text-[10px] text-white/40 uppercase">Amount</p>
                        <p className="text-sm font-bold">PKR {o.amount}</p>
                      </div>
                    </div>
                    {o.status === "pending" && (
                      <div className="flex gap-2 pt-2">
                        <button onClick={() => approveOrder(o)} className="flex-1 py-3 rounded-2xl bg-green-500 text-white font-bold text-xs hover:shadow-[0_0_20px_rgba(34,197,94,0.4)] transition-all">Approve Plan</button>
                        <button className="px-6 py-3 rounded-2xl bg-red-500/10 text-red-500 border border-red-500/20 font-bold text-xs">Reject</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* User Management */}
        {tab === "users" && (
          <div className="space-y-6">
            <div className="relative">
              <input 
                value={searchUid} 
                onChange={(e) => setSearchUid(e.target.value)} 
                placeholder="Search by 8-digit UID or Email..." 
                className="w-full bg-white/5 border border-white/10 rounded-3xl px-6 py-4 text-sm outline-none focus:border-blue-500/50 transition-all font-mono"
              />
              <button onClick={findUserByUid} className="absolute right-3 top-2.5 px-6 py-2 rounded-2xl bg-blue-500 text-white font-bold text-xs">Search</button>
            </div>

            {searchedUser && (
              <div className="p-6 rounded-3xl bg-gradient-to-br from-blue-500/10 to-transparent border border-blue-500/30 animate-in fade-in slide-in-from-bottom-4">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-full bg-blue-500 flex items-center justify-center text-3xl font-black">
                    {searchedUser.displayName?.charAt(0) || "U"}
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-black">{searchedUser.displayName}</h2>
                    <p className="text-sm text-white/50">{searchedUser.email}</p>
                    <div className="flex gap-2 mt-2">
                      <span className="px-2 py-0.5 rounded-lg bg-green-500/20 text-green-400 text-[10px] font-bold">UID: {searchedUser.numericUid}</span>
                      <span className="px-2 py-0.5 rounded-lg bg-white/10 text-white/50 text-[10px] font-bold">{searchedUser.planName} Plan</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button 
                      onClick={() => toggleBlockUser(searchedUser.uid, !!searchedUser.blocked)} 
                      className={`px-6 py-2.5 rounded-2xl font-bold text-xs border ${searchedUser.blocked ? "bg-green-500 text-white border-green-400" : "bg-red-500/10 text-red-500 border-red-500/20"}`}
                    >
                      {searchedUser.blocked ? "Unblock User" : "Block User"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/5 text-white/40 font-bold uppercase tracking-widest">
                  <tr>
                    <th className="px-6 py-4">UID</th>
                    <th className="px-6 py-4">User</th>
                    <th className="px-6 py-4">Plan</th>
                    <th className="px-6 py-4">Credits</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.slice(0, 50).map(u => (
                    <tr key={u.uid} className="hover:bg-white/5 transition-colors cursor-pointer" onClick={() => { setSearchedUser(u); window.scrollTo({top: 0, behavior: 'smooth'}); }}>
                      <td className="px-6 py-4 font-mono text-white/40">{u.numericUid}</td>
                      <td className="px-6 py-4">
                        <div className="font-bold">{u.displayName || "Unknown"}</div>
                        <div className="text-[10px] text-white/40">{u.email}</div>
                      </td>
                      <td className="px-6 py-4"><span className="px-2 py-1 rounded-lg bg-white/10 font-bold">{u.planName}</span></td>
                      <td className="px-6 py-4 font-bold text-green-400">{u.credits}</td>
                      <td className="px-6 py-4">
                        {u.blocked ? <span className="text-red-400 font-bold">Blocked</span> : <span className="text-green-400 font-bold">Active</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Global Controls */}
        {tab === "features" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className={`p-6 rounded-3xl border transition-all duration-500 ${maintenanceEnabled ? "bg-red-500/10 border-red-500/30" : "bg-white/5 border-white/10"}`}>
              <h3 className="text-lg font-black mb-1">Working Mode</h3>
              <p className="text-xs text-white/40 mb-6">Activate this to lock the platform for maintenance. Only admins will have access.</p>
              <div className="flex items-center justify-between p-4 rounded-2xl bg-black/20 border border-white/5">
                <span className="text-sm font-bold">{maintenanceEnabled ? "🔴 LOCKED" : "🟢 LIVE"}</span>
                <button 
                  onClick={() => toggleMaintenance(!maintenanceEnabled)} 
                  disabled={maintenanceSaving}
                  className={`relative w-14 h-8 rounded-full transition-all ${maintenanceEnabled ? "bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)]" : "bg-white/10"}`}
                >
                  <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all duration-300 ${maintenanceEnabled ? "left-7" : "left-1"}`} />
                </button>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
              <h3 className="text-lg font-black mb-1">Crypto Gateway</h3>
              <p className="text-xs text-white/40 mb-6">Configure your USDT/TRC20 payment address and QR code.</p>
              <div className="space-y-4">
                <input value={walletAddress} onChange={e => setWalletAddress(e.target.value)} placeholder="Wallet Address" className="w-full bg-black/20 border border-white/10 rounded-2xl px-4 py-3 text-xs outline-none font-mono" />
                <div className="flex gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden">
                    {qrUrl ? <img src={qrUrl} className="w-full h-full object-cover" /> : <QrCode className="w-6 h-6 text-white/20" />}
                  </div>
                  <label className="flex-1 flex items-center justify-center border-2 border-dashed border-white/10 rounded-2xl hover:border-green-500/50 cursor-pointer transition-all">
                    <span className="text-[10px] font-bold text-white/40 uppercase">Update QR Code</span>
                    <input type="file" hidden onChange={e => onQrFile(e.target.files?.[0] || null)} />
                  </label>
                </div>
                <button onClick={saveCryptoSettings} disabled={cryptoSaving} className="w-full py-3 rounded-2xl bg-white text-black font-black text-xs">Save Crypto Config</button>
              </div>
            </div>
          </div>
        )}

        {/* Cloudinary Tab */}
        {tab === "cloudinary" && (
           <div className="max-w-lg p-6 rounded-3xl bg-white/5 border border-white/10">
              <Cloud className="w-10 h-10 text-blue-400 mb-4" />
              <h3 className="text-xl font-black mb-2">Cloudinary Upload Config</h3>
              <p className="text-xs text-white/40 mb-6">This cloud name is used globally for screenshot uploads. Ensure it's correct to avoid upload errors.</p>
              <input value={cloudName} onChange={e => setCloudName(e.target.value)} placeholder="Cloud Name" className="w-full bg-black/20 border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none mb-4 font-mono" />
              <button onClick={saveCloudinary} disabled={cloudSaving} className="w-full py-3 rounded-2xl bg-blue-500 text-white font-black text-xs hover:shadow-lg transition-all">Update Cloud Config</button>
           </div>
        )}

      </div>

      {/* Full Screen Image Lightbox */}
      {lightbox && (
        <div className="fixed inset-0 z-[9999] bg-black/98 backdrop-blur-xl animate-in fade-in duration-300 flex items-center justify-center p-4">
          <div className="relative max-w-4xl w-full">
            <button onClick={() => setLightbox("")} className="absolute -top-12 right-0 p-2 text-white/50 hover:text-white transition-colors">
              <X className="w-8 h-8" />
            </button>
            <img src={lightbox} className="w-full h-auto max-h-[85vh] object-contain rounded-3xl shadow-2xl border border-white/10" />
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
