import React from "react";
import { Link } from "react-router-dom";

const Contact: React.FC = () => (
  <div className="min-h-screen bg-[#0f172a] text-white px-4 py-16">
    <div className="max-w-4xl mx-auto">
      <Link to="/dashboard" className="text-white/50 hover:text-white text-sm mb-8 inline-block">
        ← Back Dashboard
      </Link>
      
      <h1 className="text-4xl font-extrabold mb-2">Contact Us</h1>
      <p className="text-white/50 mb-12">Have questions or need support? We're here to help.</p>

      <div className="grid md:grid-cols-2 gap-8">
        
        {/* Left Side: Support Info */}
        <div className="space-y-8 text-white/80">
          <section>
            <h2 className="text-xl font-bold text-white mb-3">Customer Support</h2>
            <p className="leading-relaxed">
              Our dedicated support team is available to assist you with technical issues, billing inquiries, or account management. We aim to respond to all queries within 24 hours.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">Official Support Email</h2>
            <div className="p-4 bg-white/5 rounded-lg border border-white/10 inline-block">
              <p className="text-green-400 font-mono font-bold">secretgpv@gmail.com</p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-3">Business Hours</h2>
            <p className="text-sm">
              Monday – Friday: 9:00 AM – 6:00 PM (PKT)<br />
              Saturday: 10:00 AM – 2:00 PM (PKT)<br />
              Sunday: Closed
            </p>
          </section>
        </div>

        {/* Right Side: Compliance & Location */}
        <div className="bg-white/5 p-8 rounded-2xl border border-white/10 space-y-6">
          <section>
            <h3 className="text-lg font-semibold text-white mb-2">Merchant of Record Inquiries</h3>
            <p className="text-sm text-white/60 leading-relaxed">
              For billing disputes or order-related questions, you may also reach out to our authorized reseller, <strong>Paddle.com</strong>. Please include your Order ID for faster processing.
            </p>
          </section>

          <section>
            <h3 className="text-lg font-semibold text-white mb-2">Physical Presence</h3>
            <p className="text-sm text-white/60 italic">
              SecretGPV Operations<br />
              Multan, Punjab 60000<br />
              Pakistan
            </p>
          </section>

          <div className="pt-4 border-t border-white/10">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Legal Links</h3>
            <div className="flex flex-col space-y-2 text-sm text-green-400/80 underline">
              <Link to="/privacy">Privacy Policy</Link>
              <Link to="/terms">Terms & Conditions</Link>
              <Link to="/refunds">Refund Policy</Link>
            </div>
          </div>
        </div>

      </div>

      {/* Bottom Note */}
      <div className="mt-16 p-6 text-center border-t border-white/10 text-white/40 text-sm italic">
        "Your privacy is our priority. We do not store PINs or have manual access to your encrypted vaults."
      </div>
    </div>
  </div>
);

export default Contact;
