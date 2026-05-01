import React from "react";
import { Link } from "react-router-dom";

const Terms: React.FC = () => (
  <div className="min-h-screen bg-[#0f172a] text-white px-4 py-16">
    <div className="max-w-4xl mx-auto">
      <Link to="/dashboard" className="text-white/50 hover:text-white text-sm mb-8 inline-block">
        ← Back Dashboard
      </Link>
      
      <h1 className="text-4xl font-extrabold mb-2">Terms and Conditions</h1>
      <p className="text-white/50 mb-12 italic">Effective Date: May 1, 2026</p>

      <div className="space-y-10 text-white/80 text-base leading-loose text-justify">
        
        {/* Section 1: Agreement */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">1. Binding Agreement</h2>
          <p>
            By accessing or using the SecretGPV platform ("Service"), located at https://secretgpv.vercel.app, you agree to be legally bound by these Terms and Conditions and our Privacy Policy. These terms constitute a legally binding agreement between you ("User") and SecretGPV. If you do not agree to these terms, you must immediately cease all use of the platform. Continued use of the platform signifies your irrevocable acceptance of these terms and any subsequent modifications.
          </p>
        </section>

        {/* Section 2: Service Description */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">2. Description of Service</h2>
          <p>
            SecretGPV provides a secure, private photo-sharing and vault environment. The platform allows users to create PIN-protected digital "vaults" with granular controls, including view limits and time-based expiry settings. The service is provided as a Software-as-a-Service (SaaS) model, where certain features require the purchase or redemption of platform credits. We reserve the right to modify, suspend, or discontinue any aspect of the service at any time without prior notice.
          </p>
        </section>

        {/* Section 3: Billing & Paddle (Critical for Approval) */}
        <section className="p-6 bg-white/5 rounded-lg border border-white/10">
          <h2 className="text-2xl font-bold text-white mb-4 text-green-400">3. Payments, Billing, and Merchant of Record</h2>
          <p className="mb-4">
            Our order process is conducted by our online reseller and Merchant of Record, <strong>Paddle.com</strong>. Paddle is the authorized reseller for SecretGPV and provides all customer service inquiries and handles all financial returns and compliance.
          </p>
          <ul className="list-disc pl-6 space-y-3">
            <li><strong>Currency & Taxes:</strong> All prices are subject to local taxes (VAT, Sales Tax, GST) which are calculated and collected by Paddle based on your billing location.</li>
            <li><strong>Credit Delivery:</strong> Digital credits are added to your account instantly upon successful confirmation from Paddle's payment gateway.</li>
            <li><strong>Subscription/One-time:</strong> All purchases are one-time credit top-ups unless clearly marked as a recurring subscription at the time of checkout.</li>
          </ul>
        </section>

        {/* Section 4: Refund and Cancellation Policy */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">4. Refund and Cancellation Policy</h2>
          <p>
            Due to the digital nature of the SecretGPV credits and the immediate delivery of digital assets, <strong>all sales are generally final and non-refundable.</strong>
          </p>
          <p className="mt-2">
            However, we value our users' satisfaction. If you encounter a verifiable technical error (e.g., you were charged but credits were not applied), you may contact <strong>secretgpv@gmail.com</strong> within 24 hours of the transaction. We will investigate the logs and, at our sole discretion, provide a manual credit adjustment or a refund via Paddle if the service was not rendered as described.
          </p>
        </section>

        {/* Section 5: User Responsibilities and Prohibited Content */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">5. User Conduct and Content Restrictions</h2>
          <p>
            You are solely responsible for the content you upload to SecretGPV. You represent and warrant that you own or have the necessary licenses to the content you store. You are strictly prohibited from using the platform for:
          </p>
          <ul className="list-disc pl-6 space-y-2 mt-4">
            <li>Uploading illegal, sexually explicit (non-consensual), or harmful content.</li>
            <li>Harassment, stalking, or infringing upon the privacy of others.</li>
            <li>Distributing malware or attempting to breach the platform's security.</li>
            <li>Abusing the "Free Trial" system through automated scripts or multiple account creation.</li>
          </ul>
          <p className="mt-4">
            Violation of these rules will result in immediate account termination and forfeiture of all remaining credits without refund.
          </p>
        </section>

        {/* Section 6: Limitation of Liability */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">6. Limitation of Liability and Warranties</h2>
          <p>
            SecretGPV is provided on an "AS IS" and "AS AVAILABLE" basis. We make no warranties, expressed or implied, regarding the reliability or security of the service. We shall not be liable for any indirect, incidental, or consequential damages, including but not limited to loss of data, loss of profits, or unauthorized access to your vaults resulting from user negligence (e.g., sharing your PIN).
          </p>
        </section>

        {/* Section 7: Account Termination */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">7. Termination of Use</h2>
          <p>
            We reserve the right to terminate or suspend your access to the Service at our sole discretion, without notice, for conduct that we believe violates these Terms or is harmful to other users of the Service, us, or third parties, or for any other reason.
          </p>
        </section>

        {/* Section 8: Governing Law */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">8. Governing Law</h2>
          <p>
            These Terms shall be governed and construed in accordance with the laws of Pakistan, without regard to its conflict of law provisions. Any legal action or proceeding arising under these Terms will be brought exclusively in the courts located in Multan, Pakistan.
          </p>
        </section>

        {/* Section 9: Contact */}
        <section className="pt-8 border-t border-white/10">
          <h2 className="text-2xl font-bold text-white mb-4">9. Contact Us</h2>
          <p className="mb-2">Questions about these Terms and Conditions should be sent to us at:</p>
          <p className="text-green-400 font-mono">Email: secretgpv@gmail.com</p>
          <p className="text-white/60 mt-4 italic">© 2026 SecretGPV. All Rights Reserved.</p>
        </section>

      </div>
    </div>
  </div>
);

export default Terms;
            
