import React, { useEffect, useState } from "react";
import { useNavigate } from "@/lib/router-shim";
import { useAuth } from "@/contexts/AuthContext";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  setDoc,
  serverTimestamp,
  onSnapshot,
  getDoc,
  addDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import OrbitalLoader from "@/components/OrbitalLoader";
import { toast } from "sonner";
import {
  Users,
  Shield,
  BarChart3,
  Clock,
  Megaphone,
  MessageSquare,
  Search,
  Send,
  Inbox,
  CreditCard,
  Cloud,
  PlayCircle,
  CheckCircle2,
  XCircle,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { clearCloudinaryCache } from "@/lib/cloudinary";

interface UserEntry {
  uid: string;
  email: string;
  displayName: string;
  credits: number;
  planName: string;
  inviteCode: string;
  isAdmin: boolean;
  createdAt: any;
  numericUid?: string;
}
interface VaultEntry { id: string; ownerId: string; status: string; viewCount: number; }
interface CustomApp {
  id: string;
  uid: string;
  fullName: string;
  companyName: string;
  creditsRequired: number;
  gmail: string;
  description: string;
  joinDate: any;
}
interface PlanOrder {
  id: string;
  uid: string;
  name: string;
  email: string;
  plan: "Pro" | "Premium" | "Elite" | string;
  amount: number;
  paymentMethod: string;
  easypaisaName: string;
  easypaisaNumber: string;
  screenshotUrl: string;
  status: "pending" | "approved" | "rejected";
  createdAt: any;
  firebaseUid?: string;
}
interface Tutorial {
  id: string;
  title: string;
  thumbnail: string;
  videoUrl: string;
  createdAt: any;
}

type Tab =
  | "stats"
  | "orders"
  | "users"
  | "announce"
  | "custom"
  | "features"
  | "inbox"
  | "payment"
  | "upload"
  | "tutorial";

// Plan -> credits + duration days
const PLAN_CONFIG: Record<string, { credits: number; durationDays: number }> = {
  Pro: { credits: 500, durationDays: 30 },
  Premium: { credits: 1200, durationDays: 30 },
  Elite: { credits: 3500, durationDays: 365 },
};

const Admin: React.FC = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("stats");
  const [users, setUsers] = useState<UserEntry[]>([]);
  const [vaults, setVaults] = useState<VaultEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<CustomApp[]>([]);
  const [orders, setOrders] = useState<PlanOrder[]>([]);
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);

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
  const [featureSaving, setFeatureSaving] = useState(false);

  // Payment settings
  const [payName, setPayName] = useState("");
  const [payNumber, setPayNumber] = useState("");
  const [paySaving, setPaySaving] = useState(false);

  // Cloudinary
  const [cloudName, setCloudName] = useState("");
  const [cloudSaving, setCloudSaving] = useState(false);

  // Tutorial form
  const [tTitle, setTTitle] = useState("");
  const [tThumb, setTThumb] = useState("");
  const [tVideo, setTVideo] = useState("");
  const [tSaving, setTSaving] = useState(false);

  // Lightbox for screenshots
  const [lightbox, setLightbox] = useState<string | null>(null);

  useEffect(() => {
    if (!userData?.isAdmin) {
      navigate("/");
      return;
    }
    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => {
      setUsers(snap.docs.map((d) => ({ uid: d.id, ...d.data() } as UserEntry)));
    });
    const unsubVaults = onSnapshot(collection(db, "vaults"), (snap) => {
      setVaults(snap.docs.map((d) => ({ id: d.id, ...d.data() } as VaultEntry)));
    });
    const unsubApps = onSnapshot(collection(db, "custom_plan_applications"), (snap) => {
      setApplications(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CustomApp)));
    });
    const unsubOrders = onSnapshot(
      query(collection(db, "plan_orders"), orderBy("createdAt", "desc")),
      (snap) => {
        setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() } as PlanOrder)));
      },
    );
    const unsubTuts = onSnapshot(
      query(collection(db, "tutorials"), orderBy("createdAt", "desc")),
      (snap) => {
        setTutorials(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Tutorial)));
      },
    );
    getDoc(doc(db, "settings", "announcement")).then((snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setAnnEnabled(d.enabled || false);
        setAnnText(d.text || "");
        setAnnUrl(d.url || "");
      }
    });
    getDoc(doc(db, "settings", "features")).then((snap) => {
      if (snap.exists()) setSecretMsgEnabled(snap.data().secretMessageEnabled !== false);
    });
    getDoc(doc(db, "settings", "payment")).then((snap) => {
      if (snap.exists()) {
        const d = snap.data() as { receiverName?: string; receiverNumber?: string };
        setPayName(d.receiverName || "");
        setPayNumber(d.receiverNumber || "");
      }
    });
    getDoc(doc(db, "settings", "cloudinary")).then((snap) => {
      if (snap.exists()) setCloudName((snap.data() as { cloudName?: string }).cloudName || "");
    });
    setLoading(false);
    return () => {
      unsubUsers();
      unsubVaults();
      unsubApps();
      unsubOrders();
      unsubTuts();
    };
  }, [userData, navigate]);

  const saveAnnouncement = async () => {
    setAnnSaving(true);
    try {
      await setDoc(doc(db, "settings", "announcement"), {
        enabled: annEnabled,
        text: annText,
        url: annUrl || null,
        updatedAt: serverTimestamp(),
      });
      toast.success("Saved!");
    } catch {
      toast.error("Failed");
    }
    setAnnSaving(false);
  };

  const saveFeatures = async () => {
    setFeatureSaving(true);
    try {
      await setDoc(
        doc(db, "settings", "features"),
        { secretMessageEnabled: secretMsgEnabled },
        { merge: true },
      );
      toast.success("Saved!");
    } catch {
      toast.error("Failed");
    }
    setFeatureSaving(false);
  };

  const savePayment = async () => {
    if (!payName.trim() || !payNumber.trim()) return toast.error("Fill all fields");
    setPaySaving(true);
    try {
      await setDoc(doc(db, "settings", "payment"), {
        receiverName: payName.trim(),
        receiverNumber: payNumber.trim(),
        updatedAt: serverTimestamp(),
      });
      toast.success("Payment settings updated!");
    } catch {
      toast.error("Failed");
    }
    setPaySaving(false);
  };

  const saveCloudinary = async () => {
    if (!cloudName.trim()) return toast.error("Enter cloud name");
    setCloudSaving(true);
    try {
      await setDoc(doc(db, "settings", "cloudinary"), {
        cloudName: cloudName.trim(),
        updatedAt: serverTimestamp(),
      });
      clearCloudinaryCache();
      toast.success("Cloudinary updated!");
    } catch {
      toast.error("Failed");
    }
    setCloudSaving(false);
  };

  const lookupUser = () => {
    const found = users.find((u) => u.numericUid === cpUid.trim());
    if (!found) {
      toast.error("User not found");
      return;
    }
    setCpUser(found);
    setCpStep(2);
  };

  const sendCustomMessage = async () => {
    if (!cpMessage.trim()) return toast.error("Message required");
    if (!cpUser) return;
    setCpSending(true);
    try {
      await addDoc(collection(db, "admin_messages"), {
        user_uid: cpUser.numericUid,
        message: cpMessage.trim(),
        is_seen: false,
        verify_enabled: cpVerify,
        credits: cpVerify ? Number(cpCredits) || 0 : 0,
        timestamp: serverTimestamp(),
      });
      toast.success("Message sent!");
      setCpStep(1);
      setCpUid("");
      setCpUser(null);
      setCpCredits("");
      setCpMessage("");
      setCpVerify(false);
    } catch (e: any) {
      toast.error(e.message || "Failed");
    }
    setCpSending(false);
  };

  const approveOrder = async (order: PlanOrder) => {
    const cfg = PLAN_CONFIG[order.plan] || PLAN_CONFIG.Pro;
    try {
      // Find user firebase uid (numericUid stored in plan_orders.uid)
      const targetUser = users.find((u) => u.numericUid === order.uid);
      const firebaseUid = order.firebaseUid || targetUser?.uid;
      if (!firebaseUid) {
        toast.error("Could not find target user");
        return;
      }
      const expiry = new Date(Date.now() + cfg.durationDays * 86400000);
      await updateDoc(doc(db, "users", firebaseUid), {
        planName: order.plan,
        plan: order.plan,
        planStatus: "active",
        credits: cfg.credits,
        planStart: serverTimestamp(),
        planExpiry: expiry,
        expiry,
      });
      await updateDoc(doc(db, "plan_orders", order.id), {
        status: "approved",
        approvedAt: serverTimestamp(),
      });
      // Notify user
      await addDoc(collection(db, "admin_messages"), {
        user_uid: order.uid,
        message: `🎉 Dear ${order.name},\n\nYour ${order.plan} plan has been activated!\n${cfg.credits} credits added. Plan valid for ${cfg.durationDays} days.\n\nThank you for choosing SecretGPV.`,
        is_seen: false,
        verify_enabled: false,
        credits: 0,
        timestamp: serverTimestamp(),
      });
      toast.success(`${order.plan} activated for ${order.name}`);
    } catch (e: any) {
      toast.error(e.message || "Approval failed");
    }
  };

  const rejectOrder = async (order: PlanOrder) => {
    try {
      await updateDoc(doc(db, "plan_orders", order.id), {
        status: "rejected",
        rejectedAt: serverTimestamp(),
      });
      await addDoc(collection(db, "admin_messages"), {
        user_uid: order.uid,
        message: `Dear ${order.name},\n\nWe could not verify your payment for the ${order.plan} plan. Please contact support or submit a new application with a clearer screenshot.\n\nSecretGPV Team`,
        is_seen: false,
        verify_enabled: false,
        credits: 0,
        timestamp: serverTimestamp(),
      });
      toast.success("Order rejected");
    } catch {
      toast.error("Failed");
    }
  };

  const addTutorial = async () => {
    if (!tTitle.trim() || !tVideo.trim()) return toast.error("Title and video URL required");
    setTSaving(true);
    try {
      await addDoc(collection(db, "tutorials"), {
        title: tTitle.trim(),
        thumbnail: tThumb.trim(),
        videoUrl: tVideo.trim(),
        createdAt: serverTimestamp(),
      });
      setTTitle("");
      setTThumb("");
      setTVideo("");
      toast.success("Tutorial added!");
    } catch {
      toast.error("Failed");
    }
    setTSaving(false);
  };

  const deleteTutorial = async (id: string) => {
    if (!confirm("Delete this tutorial?")) return;
    try {
      await setDoc(doc(db, "tutorials", id), { deleted: true }, { merge: true });
      // Hard-delete is also fine; using soft-delete to keep history.
      // Actually let's just remove:
      const { deleteDoc } = await import("firebase/firestore");
      await deleteDoc(doc(db, "tutorials", id));
      toast.success("Deleted");
    } catch {
      toast.error("Failed");
    }
  };

  if (loading) return <OrbitalLoader />;

  const totalUsers = users.length;
  const freeUsers = users.filter((u) =>
    ["Free Trial", "No Trial", "Free"].includes(u.planName),
  ).length;
  const paidUsers = totalUsers - freeUsers;
  const totalVaults = vaults.length;
  const now = Date.now();
  const last24h = users.filter((u) => {
    const created = u.createdAt?.toDate?.() || (u.createdAt?.seconds ? new Date(u.createdAt.seconds * 1000) : null);
    return created && now - created.getTime() < 86400000;
  }).length;

  const pendingOrders = orders.filter((o) => o.status === "pending");

  const tabs: Tab[] = [
    "stats",
    "orders",
    "users",
    "announce",
    "custom",
    "features",
    "inbox",
    "payment",
    "upload",
    "tutorial",
  ];
  const tabLabels: Record<Tab, string> = {
    stats: "Stats",
    orders: `Plan Orders${pendingOrders.length ? ` (${pendingOrders.length})` : ""}`,
    users: "Users",
    announce: "Announce",
    custom: "Custom Plan",
    features: "Features",
    inbox: "Inbox",
    payment: "Payment",
    upload: "Upload",
    tutorial: "Tutorial",
  };

  const formatDate = (ts: any) => {
    if (!ts) return "-";
    const d = ts.toDate ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : null;
    return d ? d.toLocaleString() : "-";
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Admin Panel</h1>
        <div className="flex gap-2 mb-6 flex-wrap">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition ${
                tab === t ? "bg-green-500 text-white" : "bg-white/5 text-white/60"
              }`}
            >
              {tabLabels[t]}
            </button>
          ))}
        </div>

        {tab === "stats" && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { icon: <Users className="w-5 h-5 text-green-500" />, label: "Total Users", value: totalUsers },
              { icon: <Shield className="w-5 h-5 text-blue-400" />, label: "Free Users", value: freeUsers },
              { icon: <BarChart3 className="w-5 h-5 text-purple-400" />, label: "Paid Users", value: paidUsers },
              { icon: <Shield className="w-5 h-5 text-yellow-400" />, label: "Total Vaults", value: totalVaults },
              { icon: <Clock className="w-5 h-5 text-cyan-400" />, label: "New (24h)", value: last24h },
            ].map((s, i) => (
              <div key={i} className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex items-center gap-2 mb-2">
                  {s.icon}
                  <span className="text-xs text-white/50">{s.label}</span>
                </div>
                <p className="text-2xl font-bold">{s.value}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "orders" && (
          <div className="space-y-4">
            <h3 className="font-semibold flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-green-500" /> Plan Orders ({orders.length})
            </h3>
            {orders.length === 0 && (
              <p className="text-white/40 text-sm">No plan orders yet.</p>
            )}
            {orders.map((o) => (
              <div
                key={o.id}
                className={`p-5 rounded-2xl border ${
                  o.status === "pending"
                    ? "bg-yellow-500/5 border-yellow-500/30"
                    : o.status === "approved"
                      ? "bg-green-500/5 border-green-500/30"
                      : "bg-red-500/5 border-red-500/30"
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`text-xs px-2 py-1 rounded-full font-semibold uppercase ${
                      o.status === "pending"
                        ? "bg-yellow-500/20 text-yellow-300"
                        : o.status === "approved"
                          ? "bg-green-500/20 text-green-300"
                          : "bg-red-500/20 text-red-300"
                    }`}
                  >
                    {o.status}
                  </span>
                  <span className="text-xs text-white/40">{formatDate(o.createdAt)}</span>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 text-sm mb-4">
                  <div>
                    <span className="text-white/40">UID:</span>{" "}
                    <span className="font-mono">{o.uid}</span>
                  </div>
                  <div>
                    <span className="text-white/40">Name:</span> {o.name}
                  </div>
                  <div>
                    <span className="text-white/40">Email:</span> {o.email}
                  </div>
                  <div>
                    <span className="text-white/40">Plan:</span>{" "}
                    <span className="font-semibold text-green-400">{o.plan}</span>
                  </div>
                  <div>
                    <span className="text-white/40">Amount:</span> {o.amount} PKR
                  </div>
                  <div>
                    <span className="text-white/40">Method:</span> {o.paymentMethod}
                  </div>
                  <div>
                    <span className="text-white/40">EasyPaisa Name:</span> {o.easypaisaName}
                  </div>
                  <div>
                    <span className="text-white/40">EasyPaisa #:</span>{" "}
                    <span className="font-mono">{o.easypaisaNumber}</span>
                  </div>
                </div>
                {o.screenshotUrl && (
                  <button
                    onClick={() => setLightbox(o.screenshotUrl)}
                    className="mb-4 inline-flex items-center gap-2 text-xs text-blue-300 hover:text-blue-200"
                  >
                    <ExternalLink className="w-3 h-3" /> View payment screenshot
                  </button>
                )}
                {o.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => approveOrder(o)}
                      className="flex-1 py-2 rounded-xl font-semibold text-white text-sm flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Approve
                    </button>
                    <button
                      onClick={() => rejectOrder(o)}
                      className="flex-1 py-2 rounded-xl font-semibold text-white text-sm flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600"
                    >
                      <XCircle className="w-4 h-4" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "users" && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-white/40 text-left border-b border-white/10">
                  <th className="py-3 px-2">UID</th>
                  <th className="py-3 px-2">Name</th>
                  <th className="py-3 px-2">Email</th>
                  <th className="py-3 px-2">Plan</th>
                  <th className="py-3 px-2">Credits</th>
                  <th className="py-3 px-2">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.uid} className="border-b border-white/5">
                    <td className="py-3 px-2 font-mono text-xs text-white/40">
                      {u.numericUid || "-"}
                    </td>
                    <td className="py-3 px-2 text-white/70">{u.displayName || "-"}</td>
                    <td className="py-3 px-2 text-white/70">{u.email}</td>
                    <td className="py-3 px-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          ["Free Trial", "No Trial", "Free"].includes(u.planName)
                            ? "bg-white/10 text-white/50"
                            : u.planName === "Elite"
                              ? "bg-yellow-500/20 text-yellow-400"
                              : u.planName === "Custom"
                                ? "bg-purple-500/20 text-purple-400"
                                : "bg-green-500/20 text-green-400"
                        }`}
                      >
                        {u.planName}
                      </span>
                    </td>
                    <td className="py-3 px-2">{u.credits}</td>
                    <td className="py-3 px-2 text-xs text-white/40">{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "announce" && (
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 max-w-lg">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-green-500" /> Global Announcement
            </h3>
            <div className="flex items-center gap-3 mb-4 bg-white/5 p-3 rounded-xl">
              <input
                type="checkbox"
                checked={annEnabled}
                onChange={(e) => setAnnEnabled(e.target.checked)}
                className="accent-green-500 w-4 h-4"
              />
              <label className="text-sm text-white/70">Enable announcement</label>
            </div>
            <div className="mb-3">
              <label className="text-xs text-white/50 mb-1 block">Message Text</label>
              <textarea
                value={annText}
                onChange={(e) => setAnnText(e.target.value)}
                placeholder="Announcement message..."
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none resize-none"
              />
            </div>
            <div className="mb-4">
              <label className="text-xs text-white/50 mb-1 block">Link URL (optional)</label>
              <input
                type="url"
                value={annUrl}
                onChange={(e) => setAnnUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none"
              />
            </div>
            <button
              onClick={saveAnnouncement}
              disabled={annSaving}
              className="px-6 py-2 rounded-xl font-semibold text-white"
              style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}
            >
              {annSaving ? "Saving..." : "Save"}
            </button>
          </div>
        )}

        {tab === "custom" && (
          <div className="max-w-lg">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-purple-400" /> Custom Plan Management
            </h3>
            {cpStep === 1 && (
              <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
                <label className="text-sm font-medium mb-2 block">Enter User UID (8-digit)</label>
                <div className="flex gap-2">
                  <input
                    value={cpUid}
                    onChange={(e) => setCpUid(e.target.value)}
                    placeholder="e.g. 12345678"
                    maxLength={8}
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none font-mono"
                  />
                  <button
                    onClick={lookupUser}
                    className="px-4 py-2 rounded-xl bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition flex items-center gap-2"
                  >
                    <Search className="w-4 h-4" /> Find
                  </button>
                </div>
              </div>
            )}
            {cpStep === 2 && cpUser && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                  <p className="text-sm text-white/70 mb-1">
                    Email: <span className="text-white">{cpUser.email}</span>
                  </p>
                  <p className="text-sm text-white/70">
                    Joined: <span className="text-white">{formatDate(cpUser.createdAt)}</span>
                  </p>
                  <p className="text-sm text-white/70">
                    Current Plan: <span className="text-white">{cpUser.planName}</span>
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-4">
                  <div>
                    <label className="text-xs text-white/50 mb-1 block">Credit Amount</label>
                    <input
                      type="number"
                      value={cpCredits}
                      onChange={(e) => setCpCredits(e.target.value)}
                      placeholder="e.g. 5000"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/50 mb-1 block">Custom Message *</label>
                    <textarea
                      value={cpMessage}
                      onChange={(e) => setCpMessage(e.target.value)}
                      placeholder="Message to user..."
                      rows={4}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none resize-none"
                    />
                  </div>
                  <div className="flex items-center gap-3 bg-white/5 p-3 rounded-xl">
                    <input
                      type="checkbox"
                      checked={cpVerify}
                      onChange={(e) => setCpVerify(e.target.checked)}
                      className="accent-green-500 w-4 h-4"
                    />
                    <label className="text-sm text-white/70">
                      Enable Verify (allows plan activation)
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setCpStep(1);
                        setCpUser(null);
                      }}
                      className="flex-1 py-2 rounded-xl bg-white/5 text-white/50 text-sm"
                    >
                      Back
                    </button>
                    <button
                      onClick={sendCustomMessage}
                      disabled={cpSending}
                      className="flex-1 py-2 rounded-xl font-semibold text-white text-sm flex items-center justify-center gap-2"
                      style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}
                    >
                      <Send className="w-4 h-4" />
                      {cpSending ? "Sending..." : "Send Message"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "features" && (
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 max-w-lg">
            <h3 className="font-semibold mb-4">Feature Toggles</h3>
            <div className="flex items-center gap-3 mb-4 bg-white/5 p-3 rounded-xl">
              <input
                type="checkbox"
                checked={secretMsgEnabled}
                onChange={(e) => setSecretMsgEnabled(e.target.checked)}
                className="accent-green-500 w-4 h-4"
              />
              <label className="text-sm text-white/70">Secret Message System (ON/OFF)</label>
            </div>
            <button
              onClick={saveFeatures}
              disabled={featureSaving}
              className="px-6 py-2 rounded-xl font-semibold text-white"
              style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}
            >
              {featureSaving ? "Saving..." : "Save"}
            </button>
          </div>
        )}

        {tab === "inbox" && (
          <div>
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Inbox className="w-5 h-5 text-blue-400" /> Custom Plan Applications
            </h3>
            {applications.length === 0 && (
              <p className="text-white/40 text-sm">No applications yet.</p>
            )}
            <div className="space-y-3">
              {applications.map((app) => (
                <div key={app.id} className="p-4 rounded-2xl bg-white/5 border border-white/10">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-white/40">UID:</span>{" "}
                      <span className="font-mono">{app.uid}</span>
                    </div>
                    <div>
                      <span className="text-white/40">Name:</span> {app.fullName}
                    </div>
                    <div>
                      <span className="text-white/40">Gmail:</span> {app.gmail}
                    </div>
                    <div>
                      <span className="text-white/40">Company:</span> {app.companyName || "-"}
                    </div>
                    <div>
                      <span className="text-white/40">Credits:</span> {app.creditsRequired}
                    </div>
                    <div>
                      <span className="text-white/40">Date:</span> {formatDate(app.joinDate)}
                    </div>
                  </div>
                  {app.description && (
                    <p className="text-xs text-white/50 mt-2 border-t border-white/5 pt-2">
                      {app.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "payment" && (
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 max-w-lg">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-green-500" /> Payment Settings (EasyPaisa)
            </h3>
            <p className="text-xs text-white/40 mb-4">
              These details are shown to Pakistani users on the Buy Plan screen.
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-white/50 mb-1 block">Receiver Name</label>
                <input
                  value={payName}
                  onChange={(e) => setPayName(e.target.value)}
                  placeholder="Full name on EasyPaisa"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Receiver Number</label>
                <input
                  value={payNumber}
                  onChange={(e) => setPayNumber(e.target.value)}
                  placeholder="03XXXXXXXXX"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none font-mono"
                />
              </div>
              <button
                onClick={savePayment}
                disabled={paySaving}
                className="px-6 py-2 rounded-xl font-semibold text-white"
                style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}
              >
                {paySaving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        )}

        {tab === "upload" && (
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 max-w-lg">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Cloud className="w-5 h-5 text-blue-400" /> Cloudinary Configuration
            </h3>
            <p className="text-xs text-white/40 mb-4">
              All payment screenshots upload to this Cloudinary account using the unsigned preset{" "}
              <span className="font-mono text-white/60">privacy_unsigned</span>.
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-white/50 mb-1 block">Cloud Name</label>
                <input
                  value={cloudName}
                  onChange={(e) => setCloudName(e.target.value)}
                  placeholder="e.g. dxxxxxxxx"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none font-mono"
                />
              </div>
              <button
                onClick={saveCloudinary}
                disabled={cloudSaving}
                className="px-6 py-2 rounded-xl font-semibold text-white"
                style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}
              >
                {cloudSaving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        )}

        {tab === "tutorial" && (
          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 max-w-lg">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-pink-400" /> Add Tutorial
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Title *</label>
                  <input
                    value={tTitle}
                    onChange={(e) => setTTitle(e.target.value)}
                    placeholder="How to create a vault"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Thumbnail URL</label>
                  <input
                    value={tThumb}
                    onChange={(e) => setTThumb(e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Video URL (.mp4) *</label>
                  <input
                    value={tVideo}
                    onChange={(e) => setTVideo(e.target.value)}
                    placeholder="https://res.cloudinary.com/.../video.mp4"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none"
                  />
                </div>
                <button
                  onClick={addTutorial}
                  disabled={tSaving}
                  className="px-6 py-2 rounded-xl font-semibold text-white"
                  style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}
                >
                  {tSaving ? "Saving..." : "Add Tutorial"}
                </button>
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-3">Existing Tutorials ({tutorials.length})</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {tutorials.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-2xl bg-white/5 border border-white/10"
                  >
                    {t.thumbnail && (
                      <img
                        src={t.thumbnail}
                        alt={t.title}
                        className="w-full aspect-video object-cover rounded-xl mb-2"
                      />
                    )}
                    <p className="text-sm font-semibold mb-1 truncate">{t.title}</p>
                    <p className="text-xs text-white/40 truncate mb-2">{t.videoUrl}</p>
                    <button
                      onClick={() => deleteTutorial(t.id)}
                      className="inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Screenshot lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 bg-black/90 z-[100] flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <img
            src={lightbox}
            alt="Payment screenshot"
            className="max-w-full max-h-full rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            onClick={() => setLightbox(null)}
            className="absolute top-4 right-4 text-white bg-white/10 rounded-full px-4 py-2 text-sm"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
};

export default Admin;
