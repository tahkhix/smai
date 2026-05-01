import React from "react";
import { Link } from "react-router-dom";

const Refunds: React.FC = () => (
  <div className="min-h-screen bg-[#0f172a] text-white px-4 py-16">
    <div className="max-w-4xl mx-auto">
      <Link to="/dashboard" className="text-white/50 hover:text-white text-sm mb-8 inline-block">
        ← Back Dashboard
      </Link>
      
      <h1 className="text-4xl font-extrabold mb-2">Refund & Cancellation Policy</h1>
      <p className="text-white/50 mb-12 italic">Last updated: {new Date().toLocaleDateString()}</p>

      <div className="space-y-10 text-white/80 text-base leading-loose text-justify">
        
        {/* Section 1: Overview */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">1. Overview of Digital Goods Policy</h2>
          <p>
            At SecretGPV, we provide digital credits and "Vault" services that are consumed upon use or assigned to a user account immediately after purchase. Because our products are "Digital Goods" delivered via an automated system, they are non-tangible and cannot be "returned" in the traditional sense. By making a purchase on our platform (https://secretgpv.vercel.app), you acknowledge and agree to this Refund and Cancellation Policy.
          </p>
        </section>

        {/* Section 2: Paddle Role */}
        <section className="p-6 bg-white/5 rounded-lg border border-white/10">
          <h2 className="text-2xl font-bold text-white mb-4 text-green-400">2. Merchant of Record Disclosure</h2>
          <p>
            All financial transactions are processed by <strong>Paddle.com</strong>, our authorized Merchant of Record. Paddle handles all billing-related customer service and financial returns. When a refund is approved by SecretGPV, the actual reversal of funds is executed by Paddle to the original payment method used during checkout.
          </p>
        </section>

        {/* Section 3: Non-Refundable Circumstances */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">3. Non-Refundable Cases</h2>
          <p>We generally do not offer refunds in the following scenarios:</p>
          <ul className="list-disc pl-6 space-y-3 mt-4">
            <li><strong>Change of Mind:</strong> If you decide you no longer want the credits after they have been added to your account.</li>
            <li><strong>User Negligence:</strong> Loss of data due to forgetting a vault PIN, or allowing a vault to expire based on your own settings.</li>
            <li><strong>Used Credits:</strong> If any portion of a purchased credit pack has already been used to create a vault.</li>
            <li><strong>Account Termination:</strong> If your account is suspended due to a violation of our Terms of Service (e.g., uploading illegal content).</li>
          </ul>
        </section>

        {/* Section 4: Refundable Circumstances */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">4. Refundable Circumstances (The "Technical Exception")</h2>
          <p>
            We stand by the quality of our code. You may be eligible for a refund or a credit replacement under these specific conditions:
          </p>
          <ul className="list-decimal pl-6 space-y-3 mt-4">
            <li><strong>Transaction Error:</strong> You were charged twice for a single order due to a glitch in the payment gateway.</li>
            <li><strong>Non-Delivery:</strong> You completed the payment, but the credits were not applied to your account within 12 hours, and our technical team cannot resolve the manual sync.</li>
            <li><strong>Service Failure:</strong> A critical backend failure on our side prevented you from accessing the service you paid for, and we are unable to fix it within a reasonable timeframe.</li>
          </ul>
        </section>

        {/* Section 5: How to Request */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">5. How to Initiate a Refund Request</h2>
          <p>
            To request a refund, please follow these steps:
          </p>
          <ol className="list-decimal pl-6 space-y-3 mt-4">
            <li>Send an email to <strong>secretgpv@gmail.com</strong> from the Google account associated with your SecretGPV profile.</li>
            <li>Include your <strong>Paddle Order ID</strong> and a screenshot of the payment confirmation.</li>
            <li>Provide a brief explanation of the technical issue or the reason for the request.</li>
          </ol>
          <p className="mt-4 italic">
            Requests must be submitted within **24 hours** of the transaction. Our team will review the server logs and respond within 2-3 business days.
          </p>
        </section>

        {/* Section 6: Cancellation */}
        <section>
          <h2 className="text-2xl font-bold text-white mb-4">6. Cancellation of Subscriptions</h2>
          <p>
            If you have subscribed to a recurring plan (if applicable), you can cancel at any time through the "Billing" section of your dashboard. Upon cancellation, you will retain access to premium features until the end of your current billing cycle, but no pro-rated refunds will be issued for the remaining days.
          </p>
        </section>

        {/* Section 7: Contact */}
        <section className="pt-8 border-t border-white/10">
          <h2 className="text-2xl font-bold text-white mb-4">7. Contact Information</h2>
          <p className="mb-2">For any billing-related concerns, please reach out to us:</p>
          <p className="text-green-400 font-mono">Email: secretgpv@gmail.com</p>
          <p className="text-white/60 mt-4">SecretGPV Administration | Multan, Pakistan</p>
        </section>

      </div>
    </div>
  </div>
);

export default Refunds;
        
