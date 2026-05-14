import React from "react";
import { Link } from "react-router-dom";
import {
  Shield,
  Lock,
  Eye,
  Zap,
  QrCode,
  Gift,
  HelpCircle,
} from "lucide-react";

import { motion } from "framer-motion";

import logoSrc from "@/assets/logo.png";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";

const VIDEO_PATH = "/bg-video.mp4";

const Landing: React.FC = () => {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#030b07] text-white">
      
      {/* PREMIUM BACKGROUND */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">

        {/* VIDEO */}
        <video
          autoPlay
          loop
          muted
          playsInline
          className="h-full w-full object-cover opacity-40"
        >
          <source src={VIDEO_PATH} type="video/mp4" />
        </video>

        {/* DARK OVERLAY */}
        <div className="absolute inset-0 bg-[#030b07]/70"></div>

        {/* PREMIUM GREEN GLOW */}
        <div className="absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-green-500/20 blur-[160px]" />

        {/* GRID */}
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(0,255,140,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,140,0.3) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
      </div>

      {/* CONTENT */}
      <div className="relative z-10">

        {/* NAVBAR */}
        <nav className="mx-auto flex max-w-7xl items-center justify-between border-b border-white/10 bg-black/10 px-6 py-4 backdrop-blur-xl">
          <Link to="/" className="flex items-center gap-3">
            <img
              src={logoSrc}
              alt="SecretGPV logo"
              className="h-11 w-11 drop-shadow-[0_0_20px_rgba(34,197,94,0.5)]"
            />

            <span className="text-2xl font-extrabold tracking-tight">
              Secret<span className="text-green-500">GPV</span>
            </span>
          </Link>

          <div className="hidden items-center gap-6 text-sm text-white/70 md:flex">
            <a href="#features" className="transition hover:text-white">
              Features
            </a>

            <Link to="/pricing" className="transition hover:text-white">
              Pricing
            </Link>

            <Link to="/privacy" className="transition hover:text-white">
              Privacy
            </Link>

            <Link to="/terms" className="transition hover:text-white">
              Terms
            </Link>

            <Link to="/refunds" className="transition hover:text-white">
              Refunds
            </Link>

            <Link to="/contact" className="transition hover:text-white">
              Contact
            </Link>

            <Link to="/about" className="transition hover:text-white">
              About
            </Link>
          </div>

          <Link
            to="/auth"
            className="rounded-2xl px-5 py-2 text-sm font-bold text-white transition-all hover:scale-105"
            style={{
              background:
                "linear-gradient(135deg,#22c55e,#16a34a)",
              boxShadow: "0 10px 35px rgba(34,197,94,0.35)",
            }}
          >
            Get Started
          </Link>
        </nav>

        {/* HERO */}
        <section className="relative mx-auto flex max-w-7xl flex-col items-center justify-center px-6 py-24 lg:flex-row lg:gap-24">

          {/* LEFT CONTENT */}
          <motion.div
            initial={{ opacity: 0, y: 70 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
            className="max-w-2xl text-center lg:text-left"
          >
            <div className="mb-5 inline-flex items-center rounded-full border border-green-500/20 bg-green-500/10 px-4 py-2 text-xs font-semibold text-green-400 backdrop-blur-xl">
              🔒 End-to-End Privacy
            </div>

            <h1 className="mb-6 text-5xl font-black leading-tight md:text-7xl">
              Your Photos.
              <br />
              Your Rules.
              <br />
              <span className="text-green-500">
                Absolutely Private.
              </span>
            </h1>

            <p className="mb-10 text-lg leading-relaxed text-white/70">
              SecretGPV is the ultimate secure vault platform with
              PIN-protected sharing, QR access, self-destruct
              security, expiry timers, and military-grade privacy.
            </p>

            <div className="flex flex-col items-center gap-4 sm:flex-row lg:items-start">
              <Link
                to="/auth"
                className="rounded-2xl px-9 py-4 text-lg font-bold text-white transition-all hover:scale-105 active:scale-95"
                style={{
                  background:
                    "linear-gradient(135deg,#22c55e,#16a34a)",
                  boxShadow:
                    "0 15px 45px rgba(34,197,94,0.45)",
                }}
              >
                🚀 Get Started
              </Link>

              <Link
                to="/pricing"
                className="rounded-2xl border border-white/10 bg-white/5 px-9 py-4 text-lg font-semibold backdrop-blur-xl transition hover:bg-white/10"
              >
                View Pricing
              </Link>
            </div>
          </motion.div>

          {/* RIGHT SIDE PREMIUM LOCK ANIMATION */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2 }}
            className="relative mt-24 flex items-center justify-center lg:mt-0"
          >

            {/* OUTER GLOW */}
            <div className="absolute h-[420px] w-[420px] rounded-full bg-green-500/20 blur-[120px]" />

            {/* ROTATING RING */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{
                repeat: Infinity,
                duration: 14,
                ease: "linear",
              }}
              className="absolute h-[340px] w-[340px] rounded-full border border-green-500/20"
            >
              <div className="absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 rounded-full bg-green-400 shadow-[0_0_25px_#22c55e]" />
            </motion.div>

            {/* PHOTOS */}
            <motion.div
              initial={{ x: -180, y: -40, opacity: 0, rotate: -20 }}
              animate={{
                x: 40,
                y: 10,
                opacity: [0, 1, 1, 0],
                scale: [1, 1, 0.15],
                rotate: [0, 5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                repeatDelay: 1,
              }}
              className="absolute left-0 top-10 h-24 w-24 overflow-hidden rounded-3xl border border-white/20 bg-white/10 backdrop-blur-xl"
            >
              <img
                src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=500&auto=format&fit=crop"
                className="h-full w-full object-cover"
              />
            </motion.div>

            <motion.div
              initial={{ x: -200, y: 70, opacity: 0, rotate: 15 }}
              animate={{
                x: 20,
                y: 30,
                opacity: [0, 1, 1, 0],
                scale: [1, 1, 0.15],
                rotate: [0, -5],
              }}
              transition={{
                duration: 2,
                delay: 0.5,
                repeat: Infinity,
                repeatDelay: 1,
              }}
              className="absolute left-0 top-32 h-24 w-24 overflow-hidden rounded-3xl border border-white/20 bg-white/10 backdrop-blur-xl"
            >
              <img
                src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=500&auto=format&fit=crop"
                className="h-full w-full object-cover"
              />
            </motion.div>

            <motion.div
              initial={{ x: -170, y: 160, opacity: 0, rotate: -10 }}
              animate={{
                x: 40,
                y: 55,
                opacity: [0, 1, 1, 0],
                scale: [1, 1, 0.15],
                rotate: [0, 5],
              }}
              transition={{
                duration: 2,
                delay: 1,
                repeat: Infinity,
                repeatDelay: 1,
              }}
              className="absolute left-0 top-56 h-24 w-24 overflow-hidden rounded-3xl border border-white/20 bg-white/10 backdrop-blur-xl"
            >
              <img
                src="https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=500&auto=format&fit=crop"
                className="h-full w-full object-cover"
              />
            </motion.div>

            {/* LOCK */}
            <div className="relative flex h-[320px] w-[240px] items-center justify-center">

              {/* SHACKLE */}
              <motion.div
                initial={{
                  y: -30,
                  rotate: -18,
                  borderColor: "#ffffff",
                }}
                animate={{
                  y: 0,
                  rotate: 0,
                  borderColor: "#22c55e",
                }}
                transition={{
                  delay: 2,
                  duration: 0.8,
                  type: "spring",
                  stiffness: 200,
                }}
                className="absolute top-0 h-[120px] w-[110px] rounded-t-full border-[14px] border-b-0"
                style={{
                  boxShadow:
                    "0 0 30px rgba(34,197,94,0.4)",
                }}
              />

              {/* LOCK BODY */}
              <div
                className="absolute bottom-0 flex h-[210px] w-[240px] items-center justify-center overflow-hidden rounded-[40px] border border-green-500/30"
                style={{
                  background:
                    "linear-gradient(145deg,#04140d,#0d2d1d)",
                  boxShadow:
                    "0 0 50px rgba(34,197,94,0.25)",
                }}
              >

                {/* SHINE */}
                <motion.div
                  initial={{ x: -300 }}
                  animate={{ x: 300 }}
                  transition={{
                    repeat: Infinity,
                    duration: 3,
                    ease: "linear",
                  }}
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                />

                {/* KEYHOLE */}
                <div className="relative">
                  <div className="h-8 w-8 rounded-full bg-green-400 shadow-[0_0_30px_#22c55e]" />
                  <div className="absolute left-1/2 top-5 h-10 w-4 -translate-x-1/2 rounded-full bg-green-400 shadow-[0_0_30px_#22c55e]" />
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* FEATURES */}
        <section
          id="features"
          className="mx-auto max-w-6xl px-6 py-24"
        >
          <h2 className="mb-14 text-center text-4xl font-black">
            Why <span className="text-green-500">SecretGPV</span>?
          </h2>

          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                icon: <Lock className="h-8 w-8 text-green-500" />,
                title: "PIN-Protected Vaults",
                desc: "Every vault is secured with a unique PIN.",
              },
              {
                icon: <Eye className="h-8 w-8 text-green-500" />,
                title: "View Limits",
                desc: "Auto-destroy after view limits complete.",
              },
              {
                icon: <Shield className="h-8 w-8 text-green-500" />,
                title: "Self Destruct",
                desc: "No traces left behind after expiry.",
              },
              {
                icon: <QrCode className="h-8 w-8 text-green-500" />,
                title: "QR Sharing",
                desc: "Share beautiful branded QR vaults.",
              },
              {
                icon: <Zap className="h-8 w-8 text-green-500" />,
                title: "Lightning Fast",
                desc: "Powered by Cloudflare Edge.",
              },
              {
                icon: <Gift className="h-8 w-8 text-green-500" />,
                title: "Referral Rewards",
                desc: "Invite friends and earn credits.",
              },
            ].map((f, i) => (
              <ScrollReveal key={i} delay={i * 0.1}>
                <motion.div
                  whileHover={{
                    y: -10,
                    scale: 1.03,
                  }}
                  className="rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl transition"
                >
                  <div className="mb-5">{f.icon}</div>

                  <h3 className="mb-3 text-xl font-bold">
                    {f.title}
                  </h3>

                  <p className="text-sm leading-relaxed text-white/60">
                    {f.desc}
                  </p>
                </motion.div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-4xl px-6 py-20">
          <h2 className="mb-10 text-center text-4xl font-black">
            Frequently Asked{" "}
            <span className="text-green-500">
              Questions
            </span>
          </h2>

          <div className="space-y-5">
            {[
              {
                q: "What is SecretGPV?",
                a: "SecretGPV is a secure private photo vault platform.",
              },
              {
                q: "Is SecretGPV secure?",
                a: "Yes. PIN, expiry, self-destruct, and encrypted storage.",
              },
              {
                q: "What is QR vault sharing?",
                a: "Secure QR codes that open protected private vaults.",
              },
            ].map((faq, i) => (
              <ScrollReveal key={i}>
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl"
                >
                  <h3 className="flex items-center gap-2 font-semibold">
                    <HelpCircle className="h-5 w-5 text-green-500" />
                    {faq.q}
                  </h3>

                  <p className="mt-3 text-sm text-white/60">
                    {faq.a}
                  </p>
                </motion.div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* FOOTER */}
        <Footer />
      </div>
    </div>
  );
};

export default Landing;
