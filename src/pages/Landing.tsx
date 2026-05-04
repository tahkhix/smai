import React from "react";
import { Link } from "react-router-dom";
import { Shield, Lock, Eye, Zap, QrCode, Gift, HelpCircle } from "lucide-react";
import logoSrc from "@/assets/logo.png";
import Footer from "@/components/Footer";
// Agar aapne video public folder mein rakhi hai to path check kar lein
const VIDEO_PATH = "/Neural_network_forming_geometric.mp4"; 

const Landing: React.FC = () => {
  return (
    <div className="relative min-h-screen bg-[#0f172a] text-white overflow-x-hidden">
      
      {/* --- VIDEO BACKGROUND LAYER --- */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-60" // Opacity se video subtle rahay gi
        >
          <source src={VIDEO_PATH} type="bg-video.mp4" />
        </video>
        {/* Dark Gradient Overlay: Is se text saaf nazar aaye ga aur corners premium lagein ge */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0f172a]/80 via-transparent to-[#0f172a]"></div>
      </div>

      {/* --- MAIN CONTENT LAYER (z-10 taake content video ke upar aaye) --- */}
      <div className="relative z-10">
        
        {/* Navbar */}
        <nav className="flex items-center justify-between px-6 py-4 border-b border-white/10 max-w-7xl mx-auto backdrop-blur-md bg-black/10">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoSrc} alt="SecretGPV logo" className="w-10 h-10" />
            <span className="text-xl font-bold tracking-tight">Secret<span className="text-green-500">GPV</span></span>
          </Link>
          <div className="hidden md:flex items-center gap-6 text-sm text-white/70">
            <a href="#features" className="hover:text-white transition">Features</a>
            <Link to="/pricing" className="hover:text-white transition">Pricing</Link>
            <Link to="/privacy" className="hover:text-white transition">Privacy</Link>
            <Link to="/terms" className="hover:text-white transition">Terms</Link>
            <Link to="/refunds" className="hover:text-white transition">Refunds</Link>
            <Link to="/contact" className="hover:text-white transition">Contact</Link>
            <Link to="/about" className="hover:text-white transition">About</Link>
          </div>
          <Link to="/auth" className="px-5 py-2 rounded-xl text-sm font-semibold text-white transition hover:brightness-110" style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>Get Started</Link>
        </nav>

        {/* Hero Section */}
        <section className="flex flex-col items-center text-center py-32 px-6 max-w-4xl mx-auto">
          <div className="mb-4 px-3 py-1 rounded-full text-xs font-medium text-green-400 bg-green-500/10 border border-green-500/20 backdrop-blur-sm">
            🔒 End-to-End Privacy
          </div>
          <h1 className="text-4xl md:text-7xl font-extrabold leading-tight mb-6 drop-shadow-2xl">
            Your Photos. Your Rules.<br /><span className="text-green-500">Absolutely Private.</span>
          </h1>
          <p className="text-lg md:text-xl text-white/80 max-w-2xl mb-10 drop-shadow-md">
            SecretGPV is the most secure way to share private photos. PIN-protected vaults, 
            self-destructing links, and zero-knowledge architecture.
          </p>
          <Link to="/auth" 
            className="px-10 py-5 rounded-2xl text-xl font-bold text-white transition-all hover:scale-105 active:scale-95" 
            style={{ 
              background: "linear-gradient(135deg, #22c55e, #16a34a)", 
              boxShadow: "0 0 30px rgba(34,197,94,0.4)" 
            }}>
            🚀 Get Started — It's Free
          </Link>
        </section>

        {/* Features Section - Added Glassmorphism Effect */}
        <section id="features" className="py-20 px-6 max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Why <span className="text-green-500">SecretGPV</span>?</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: <Lock className="w-8 h-8 text-green-500" />, title: "PIN-Protected Vaults", desc: "Every vault is secured with a unique PIN. Only those with the code can view." },
              { icon: <Eye className="w-8 h-8 text-green-500" />, title: "View Limits", desc: "Set how many times a vault can be viewed. After that, it's gone forever." },
              { icon: <Shield className="w-8 h-8 text-green-500" />, title: "Self-Destruct", desc: "Vaults can auto-delete after viewing. No traces left behind." },
              { icon: <QrCode className="w-8 h-8 text-green-500" />, title: "QR Code Sharing", desc: "Generate beautiful branded QR codes for easy, elegant sharing." },
              { icon: <Zap className="w-8 h-8 text-green-500" />, title: "Lightning Fast", desc: "Built on Cloudflare's edge network for sub-100ms response times." },
              { icon: <Gift className="w-8 h-8 text-green-500" />, title: "Referral Rewards", desc: "Invite friends and earn credits. Share the privacy revolution." },
            ].map((f, i) => (
              <div key={i} className="p-8 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md hover:bg-white/10 hover:border-green-500/40 transition-all duration-300">
                <div className="mb-4">{f.icon}</div>
                <h3 className="text-xl font-semibold mb-2">{f.title}</h3>
                <p className="text-white/60 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Baki Sections (FAQ, etc.) yahan as it is aayengi... */}
        
        {/* Footer */}
        <Footer />
      </div>
    </div>
  );
};

export default Landing;
          
