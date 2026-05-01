import React from "react";
import { Link } from "react-router-dom";

const Privacy: React.FC = () => (
  <div className="min-h-screen bg-[#0f172a] text-white px-4 py-16">
    <div className="max-w-4xl mx-auto">
      <Link to="/dashboard" className="text-white/50 hover:text-white text-sm mb-8 inline-block">
        ← Back Dashboard
      </Link>
      
      <h1 className="text-4xl font-extrabold mb-2">Privacy Policy</h1>
      <p className="text-white/50 mb-12 italic">Last updated: {new Date().toLocaleDateString()}</p>

      <div className="space-y-10 text-white/80 text-base leading-loose text-justify">
        
        {/* Section 1: Introduction */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">1. Introduction and Scope</h2>
          <p>
            Welcome to SecretGPV ("we," "our," or "us"). This Privacy Policy is the primary legal document governing the privacy protocols of our platform located at https://secretgpv.vercel.app. We take your privacy with the utmost seriousness and have engineered our infrastructure to prioritize data minimization. This document outlines how we collect, process, store, and protect your personal information in strict accordance with global data protection standards, including the General Data Protection Regulation (GDPR), the California Consumer Privacy Act (CCPA), and other international privacy frameworks. By accessing SecretGPV, you signify your explicit consent to the practices described herein.
          </p>
        </section>

        {/* Section 2: Data Collection */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">2. Detailed Information Collection</h2>
          <p className="mb-4">
            SecretGPV operates on a principle of "Privacy by Design." We only collect data that is mechanically necessary to facilitate the "Secure Vault" experience.
          </p>
          <ul className="list-disc pl-6 space-y-3">
            <li><strong>Identity Data:</strong> When you authenticate via Google OAuth, we receive your unique Google ID, email address, display name, and public profile picture URL. This data is used exclusively for account creation and session management.</li>
            <li><strong>Technical Security Data (Fingerprinting):</strong> To protect our ecosystem from automated abuse and "credit farming," we collect device-specific metadata, including browser versions, operating system details, and IP addresses. This helps us ensure that free trial credits are utilized fairly.</li>
            <li><strong>Transactional Data:</strong> While we do not process payments directly, we receive webhook notifications from our payment partner, Paddle, which include transaction status, order IDs, and subscription tiers.</li>
          </ul>
        </section>

        {/* Section 3: Merchant of Record (Paddle) */}
        <section className="p-6 bg-white/5 rounded-lg border border-white/10">
          <h2 className="text-2xl font-bold text-white mb-4 text-green-400">3. Merchant of Record & Payment Security</h2>
          <p>
            Our order process is conducted by our online reseller and Merchant of Record, <strong>Paddle.com</strong>. Paddle is responsible for all financial compliance, tax collection (VAT/GST), and payment security. When purchasing credits on SecretGPV, you are entering into a transaction with Paddle. SecretGPV <strong>never</strong> stores, sees, or has access to your full credit card numbers, CVV codes, or bank login credentials. Paddle provides us with a secure token to verify your purchase and grant you platform credits. For more information, please review Paddle’s Privacy Policy.
          </p>
        </section>

        {/* Section 4: Data Storage Infrastructure */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">4. Infrastructure and Storage Architecture</h2>
          <p>
            The security of your "Vault" is maintained through a multi-layered cloud architecture:
          </p>
          <div className="grid md:grid-cols-3 gap-4 mt-4">
            <div className="p-4 bg-white/5 rounded">
              <h3 className="font-bold text-white mb-2 underline">Cloudflare R2</h3>
              <p className="text-sm text-white/60 text-left">All media files are stored on Cloudflare's S3-compatible R2 storage, which features AES-256 at-rest encryption.</p>
            </div>
            <div className="p-4 bg-white/5 rounded">
              <h3 className="font-bold text-white mb-2 underline">Firebase Firestore</h3>
              <p className="text-sm text-white/60 text-left">Metadata, including PIN hashes and expiry timestamps, is managed via Google Firebase with strict server-side security rules.</p>
            </div>
            <div className="p-4 bg-white/5 rounded">
              <h3 className="font-bold text-white mb-2 underline">Vercel Edge</h3>
              <p className="text-sm text-white/60 text-left">Our frontend is hosted on Vercel's global edge network, providing low-latency and secure HTTPS-only access.</p>
            </div>
          </div>
        </section>

        {/* Section 5: Ephemeral Data and Deletion */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">5. Ephemeral Data & The "Right to be Forgotten"</h2>
          <p>
            SecretGPV is unique because it is designed for data to disappear. Once a vault reaches its "View Limit" or "Expiry Date," our system triggers an automated purge. This purge removes the media from Cloudflare and the entry from Firestore. Furthermore, under GDPR Article 17, you have the right to request manual deletion of your entire account. Upon receiving a request at <strong>secretgpv@gmail.com</strong>, we will permanently erase all your data from our active databases and backup logs within 7 business days.
          </p>
        </section>

        {/* Section 6: Cookies and Analytics */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">6. Cookies and Tracking Protocol</h2>
          <p>
            We use "Strictly Necessary" cookies to maintain user sessions. Without these cookies, the vault functionality would be inaccessible as the system would not recognize your authorization. We do not use third-party tracking cookies for targeted advertising. Any analytics data we collect is anonymized and used solely to optimize the performance of the React application and Cloudflare workers.
          </p>
        </section>

        {/* Section 7: Legal Compliance */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">7. International Data Transfers</h2>
          <p>
            SecretGPV is a global platform. By using the service, you understand that your data will be processed on servers located in the United States and the European Union, managed by our service providers (Google, Vercel, Cloudflare). We ensure that all our sub-processors comply with the Data Privacy Framework and maintain Standard Contractual Clauses (SCCs) to protect your data across borders.
          </p>
        </section>

        {/* Section 8: Contact */}
        <section className="pt-8 border-t border-white/10">
          <h2 className="text-2xl font-bold text-white mb-4">8. Contact Information</h2>
          <p className="mb-2">For any inquiries regarding this detailed Privacy Policy or to exercise your data rights, please contact our administration:</p>
          <p className="text-green-400 font-mono">Email: secretgpv@gmail.com</p>
          <p className="text-white/60 mt-4">Based in Multan, Punjab, Pakistan.</p>
        </section>

      </div>
    </div>
  </div>
);

export default Privacy;
          
