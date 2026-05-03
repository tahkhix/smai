import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toast } from "sonner";
import logoSrc from "@/assets/logo.png";

const CustomPlanOrder: React.FC = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();
  
  // Initial state setup with local state updates
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [credits, setCredits] = useState("");
  const [email, setEmail] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Sync with userData when it loads
  useEffect(() => {
    if (userData) {
      setName(userData.displayName || "");
      setEmail(userData.email || "");
    }
  }, [userData]);

  const handleOrder = async () => {
    // Check points
    if (!name.trim()) return toast.error("Full Name is required");
    if (!credits.trim()) return toast.error("Please specify credits");
    if (!email.trim()) return toast.error("Gmail is required");
    if (!userData?.uid) return toast.error("User session not found. Please re-login.");

    setSubmitting(true);
    try {
      // 1. Save to custom_plan_applications
      await addDoc(collection(db, "custom_plan_applications"), {
        uid: userData.numericUid || "N/A",
        firebaseUid: userData.uid,
        fullName: name.trim(),
        companyName: company.trim() || "Individual",
        creditsRequired: Number(credits),
        gmail: email.trim(),
        description: description.trim(),
        status: "pending", // Added status for better admin tracking
        joinDate: serverTimestamp(),
      });

      toast.success("Application submitted successfully!");

      // 2. Immediate local success UI
      setSubmitted(true);

      // 3. Send auto-message (Wait 5 seconds instead of 10 for better UX)
      setTimeout(async () => {
        try {
          await addDoc(collection(db, "admin_messages"), {
            user_uid: userData.numericUid || "",
            message: `Dear ${name},\n\nYour Custom Plan application has been received.\nOur team will review your request and contact you within 6–24 hours.\n\nThanks for choosing SecretGPV!`,
            is_seen: false,
            verify_enabled: false,
            credits: 0,
            timestamp: serverTimestamp(),
          });
        } catch (msgErr) {
          console.error("Auto-message error:", msgErr);
        }
      }, 5000);

      // 4. Redirect after delay
      setTimeout(() => navigate("/dashboard"), 3000);
    } catch (err: any) {
      console.error("Firestore Error:", err);
      toast.error(err.message || "Submission failed. Please check internet.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="fixed inset-0 z-[9999] bg-[#0f172a] flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Application Submitted!</h1>
          <p className="text-white/50 text-sm">Redirecting to dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-8">
      <div className="max-w-lg mx-auto">
        <button onClick={() => navigate("/pricing")} className="text-white/50 hover:text-white text-sm mb-6 flex items-center gap-2">
          ← Back to Plans
        </button>

        <div className="flex items-center gap-3 mb-6">
          <img src={logoSrc} alt="Logo" className="w-10 h-10 object-contain" />
          <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">Custom Plan</h1>
        </div>

        <div className="p-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 mb-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs leading-relaxed text-yellow-200/80">
            Kindly fill the form below to apply. Our team will review your requirements and contact you via Gmail.
          </p>
        </div>

        <div className="space-y-4 bg-white/5 p-6 rounded-3xl border border-white/10">
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5 ml-1">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none text-sm focus:border-green-500/50 transition-all" />
          </div>
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5 ml-1">Company / Brand Name</label>
            <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Optional" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none text-sm focus:border-green-500/50 transition-all" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-white/50 mb-1.5 ml-1">Credits Required</label>
              <input type="number" value={credits} onChange={(e) => setCredits(e.target.value)} placeholder="e.g. 5000" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none text-sm focus:border-green-500/50 transition-all" />
            </div>
            <div>
              <label className="block text-xs font-medium text-white/50 mb-1.5 ml-1">Your Gmail</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@gmail.com" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none text-sm focus:border-green-500/50 transition-all" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5 ml-1">Describe Requirements</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What kind of usage do you expect?" rows={4} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none text-sm resize-none focus:border-green-500/50 transition-all" />
          </div>
        </div>

        <button
          onClick={handleOrder}
          disabled={!name || !credits || !email || submitting}
          className="w-full mt-6 py-4 rounded-2xl font-bold text-white transition active:scale-[0.98] disabled:opacity-40 flex items-center justify-center gap-2"
          style={{ 
            background: "linear-gradient(135deg, #22c55e, #16a34a)",
            boxShadow: "0 8px 25px rgba(22,163,74,0.2)"
          }}
        >
          {submitting ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</> : "Submit Application"}
        </button>
      </div>
    </div>
  );
};

export default CustomPlanOrder;
