import React from "react";
import { Link } from "react-router-dom";
import { Shield, Lock, Eye, Zap, QrCode, Gift, HelpCircle } from "lucide-react";
import logoSrc from "@/assets/logo.png";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";

const VIDEO_PATH = "/bg-video.mp4"; 
const WILK_VIDEO_PATH = "/wilk.mp4"; // End card ke liye alag video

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
          className="w-full h-full object-cover opacity-60"
        >
          <source src={VIDEO_PATH} type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0f172a]/80 via-transparent to-[#0f172a]"></div>
      </div>

      {/* --- CONTENT LAYER --- */}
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

        {/* Hero */}
        <section className="flex flex-col items-center text-center py-24 px-6 max-w-4xl mx-auto">
          <div className="mb-4 px-3 py-1 rounded-full text-xs font-medium text-green-400 bg-green-500/10 border border-green-500/20 backdrop-blur-sm">🔒 End-to-End Privacy</div>
          <h1 className="text-4xl md:text-7xl font-extrabold leading-tight mb-6 drop-shadow-2xl">
            Your Photos. Your Rules.<br /><span className="text-green-500">Absolutely Private.</span>
          </h1>
          <p className="text-lg text-white/80 max-w-2xl mb-10 drop-shadow-md">
            SecretGPV is the most secure way to share private photos. PIN-protected vaults,
            self-destructing links, view limits, and zero-knowledge architecture.
          </p>
          <Link to="/auth" className="px-8 py-4 rounded-2xl text-lg font-bold text-white transition-all hover:scale-105 active:scale-95" style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", boxShadow: "0 10px 40px rgba(22,163,74,0.4)" }}>
            🚀 Get Started — It's Free
          </Link>
        </section>

        {/* --- CARD 1: LOCK ANIMATION ONLY THUMBNAIL (SOLID BG) --- */}
        <ScrollReveal>
          <section className="flex flex-col items-center justify-center py-10 px-6">
            
            {/* Custom CSS for Complete Enclosed Animation */}
            <style dangerouslySetInnerHTML={{__html: `
              @keyframes lockFloatShift {
                0%, 100% { transform: translate(-50%, -50%) translateY(0px); }
                30% { transform: translate(-50%, -50%) translateY(-5px); }
                /* 3.4s par jab text niklega to lock left side shift hoga (-85% x-axis) */
                45%, 85% { transform: translate(-85%, -50%) translateY(0px); } 
              }
              @keyframes enclosedExplode1 {
                0% { opacity: 0; transform: translate(-50%, -50%) scale(0.2); }
                20%, 50% { opacity: 1; transform: translate(-125%, -125%) scale(1) rotate(-10deg); }
                80%, 100% { opacity: 0; transform: translate(-50%, -50%) scale(0.05); filter: blur(3px); }
              }
              @keyframes enclosedExplode2 {
                0% { opacity: 0; transform: translate(-50%, -50%) scale(0.2); }
                20%, 50% { opacity: 1; transform: translate(25%, -125%) scale(1) rotate(12deg); }
                80%, 100% { opacity: 0; transform: translate(-50%, -50%) scale(0.05); filter: blur(3px); }
              }
              @keyframes enclosedExplode3 {
                0% { opacity: 0; transform: translate(-50%, -50%) scale(0.2); }
                20%, 50% { opacity: 1; transform: translate(-125%, 25%) scale(1) rotate(-8deg); }
                80%, 100% { opacity: 0; transform: translate(-50%, -50%) scale(0.05); filter: blur(3px); }
              }
              @keyframes enclosedExplode4 {
                0% { opacity: 0; transform: translate(-50%, -50%) scale(0.2); }
                20%, 50% { opacity: 1; transform: translate(25%, 25%) scale(1) rotate(15deg); }
                80%, 100% { opacity: 0; transform: translate(-50%, -50%) scale(0.05); filter: blur(3px); }
              }
              @keyframes enclosedTextShow {
                0%, 45% { opacity: 0; transform: translate(-20%, -50%) scale(0.7); filter: blur(5px); }
                60%, 90% { opacity: 1; transform: translate(20%, -50%) scale(1); filter: blur(0); }
                100% { opacity: 0; transform: translate(-20%, -50%) scale(0.8); }
              }
              .th-scene {
                position: relative;
                width: 320px;
                height: 320px;
                overflow: hidden;
                border-radius: 24px;
                background: #0b1329; /* Solid Dark Non-Transparent Background */
                border: 2px solid rgba(34, 197, 94, 0.3);
                box-shadow: 0 20px 40px rgba(0,0,0,0.6);
              }
              .th-lock-wrap {
                position: absolute;
                left: 50%;
                top: 50%;
                transform: translate(-50%, -50%);
                animation: lockFloatShift 4.5s cubic-bezier(0.25, 1, 0.5, 1) infinite;
                z-index: 3;
              }
              .th-photo {
                position: absolute;
                top: 50%;
                left: 50%;
                width: 50px;
                height: 50px;
                border-radius: 12px;
                overflow: hidden;
                border: 2px solid rgba(255, 255, 255, 0.2);
                opacity: 0;
                z-index: 2;
              }
              .th-p1 { animation: enclosedExplode1 4.5s ease-in-out infinite; animation-delay: 0.2s; }
              .th-p2 { animation: enclosedExplode2 4.5s ease-in-out infinite; animation-delay: 0.5s; }
              .th-p3 { animation: enclosedExplode3 4.5s ease-in-out infinite; animation-delay: 0.8s; }
              .th-p4 { animation: enclosedExplode4 4.5s ease-in-out infinite; animation-delay: 1.1s; }
              .th-secret {
                position: absolute;
                top: 50%;
                left: 50%;
                font-size: 18px;
                font-weight: 800;
                letter-spacing: 2px;
                white-space: nowrap;
                opacity: 0;
                z-index: 1;
                background: linear-gradient(90deg, #22c55e, #86efac, #ffffff);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                text-shadow: 0 0 10px rgba(34,197,94,0.4);
                animation: enclosedTextShow 4.5s cubic-bezier(0.25, 1, 0.5, 1) infinite;
              }
            `}} />

            {/* Thumbnail Animation Container */}
            <div className="th-scene">
              
              {/* Flying Photos inside bounds */}
              <div className="th-photo th-p1"><img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=150" alt="img" /></div>
              <div className="th-photo th-p2"><img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=150" alt="img" /></div>
              <div className="th-photo th-p3"><img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=150" alt="img" /></div>
              <div className="th-photo th-p4"><img src="https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?q=80&w=150" alt="img" /></div>

              {/* Shifting Lock Icon */}
              <div className="th-lock-wrap">
                <svg width="75" height="75" viewBox="0 0 24 24" className="filter drop-shadow-[0_0_15px_rgba(34,197,94,0.4)]">
                  <defs>
                    <linearGradient id="green-glow-lock" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="60%" stopColor="#4ade80" />
                      <stop offset="100%" stopColor="#22c55e" />
                    </linearGradient>
                  </defs>
                  <path fill="url(#green-glow-lock)" d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
                </svg>
              </div>

              {/* Text Perfect Alignment out of Lock */}
              <div className="th-secret">
                SECRET GPV
              </div>
            </div>

          </section>
        </ScrollReveal>

        {/* What is SecretGPV */}
        <ScrollReveal>
          <section className="py-16 px-6 max-w-4xl mx-auto backdrop-blur-sm bg-white/5 rounded-3xl border border-white/10 my-10">
            <h2 className="text-3xl font-bold text-center mb-6">What is <span className="text-green-500">SecretGPV</span>?</h2>
            <p className="text-white/70 text-center leading-relaxed max-w-3xl mx-auto">
              SecretGPV is a secure private photo sharing platform that allows users to create encrypted photo vaults.
              Users can share photos using QR codes and PIN protection. Each vault supports expiry timers and
              self-destruct view limits, ensuring maximum privacy and control over your shared content.
            </p>
          </section>
        </ScrollReveal>

        {/* Features */}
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
              <ScrollReveal key={i} delay={i * 0.1}>
                <div className="p-8 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md hover:bg-white/10 hover:border-green-500/40 transition-all duration-300 h-full">
                  <div className="mb-4">{f.icon}</div>
                  <h3 className="text-xl font-semibold mb-2">{f.title}</h3>
                  <p className="text-white/60 text-sm">{f.desc}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 px-6 max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-10">Frequently Asked <span className="text-green-500">Questions</span></h2>
          <div className="space-y-4">
            {[
              { q: "What is SecretGPV?", a: "SecretGPV is a private photo sharing platform with QR and PIN security, expiry timers, and self-destruct features for maximum privacy." },
              { q: "How do I create a vault?", a: "Login with Google, upload photos, set a PIN, configure expiry and view limits, and generate a QR code or copy the vault link to share." },
              { q: "What is a SecretGPV QR code?", a: "It is a secure, branded code that opens a private vault. The recipient must enter the correct PIN to view the photos." },
              { q: "Is SecretGPV secure?", a: "Yes. It uses PIN protection, expiry timers, self-destruct features, and zero-knowledge architecture. Photos are stored on encrypted Cloudflare R2 infrastructure." },
              { q: "Do you offer refunds?", a: "Yes, we offer refunds for technical issues. Please check our Refund Policy for more details." },
            ].map((faq, i) => (
              <ScrollReveal key={i} delay={i * 0.1}>
                <div className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm hover:bg-white/10 transition">
                  <h3 className="font-semibold text-sm flex items-center gap-2"><HelpCircle className="w-4 h-4 text-green-500" /> {faq.q}</h3>
                  <p className="text-white/50 text-sm mt-2">{faq.a}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* --- CARD 2: WILK VIDEO ANIMATION CARD (At the very end of questions) --- */}
        <ScrollReveal>
          <section className="flex flex-col items-center justify-center py-12 px-6">
            <div className="relative w-[320px] h-[200px] overflow-hidden rounded-2xl border border-white/10 bg-[#0f172a] shadow-2xl">
              <video
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              >
                <source src={WILK_VIDEO_PATH} type="video/mp4" />
              </video>
              <div className="absolute bottom-3 left-4 bg-black/60 px-3 py-1 rounded-md text-xs font-medium tracking-wide text-green-400 backdrop-blur-sm">
                Intro Showcase
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* Trust */}
        <section className="py-16 px-6 text-center border-t border-white/10 bg-black/20 backdrop-blur-sm">
          <p className="text-white/40 text-sm uppercase tracking-widest font-semibold">Trusted by privacy-conscious users worldwide</p>
        </section>

        {/* Footer */}
        <Footer />
      </div>

      {/* Hidden SEO Content (for Google Bots) */}
      <section id="how-it-works" className="sr-only">
        <h2>How to Create a Vault</h2>
        <p>Login using Google, Click Create Vault, Upload private photos, Set a PIN, Set , Generate QR.</p>
      </section>
    </div>
  );
};

export default Landing;
                                             
