"use client";

import React from "react";
import Link from "next/link";
// import { Card } from "@/components/common/Card";

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold mb-6 text-center">Privacy Policy</h1>
      <section className="mb-6">
        <p className="mb-2">We are committed to protecting your privacy and personal information when using our booking platform with Google Calendar &amp; Google Meeting. For terms of use, see our <Link href='/terms-of-service' className="text-blue-600 underline">Terms of Service</Link>. Need help? Visit our <Link href='/' className="text-blue-600 underline">Home</Link> </p>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">1. Information Collection and Use</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>We only collect necessary information to provide booking services and sync with Google Calendar and Google Meeting. <br/> <span className="text-gray-500 text-sm">Example: Your email is used to send booking confirmations.</span></li>
          <li>Your personal information will not be shared with third parties without your consent, except as required by law.</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">2. Data Security</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>We apply appropriate security measures to protect your personal data from unauthorized access, loss, or misuse. <br/> <span className="text-gray-500 text-sm">Example: All sensitive data is encrypted in transit.</span></li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">3. User Rights</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>You have the right to access, edit, or delete your personal information at any time. <br/> <span className="text-gray-500 text-sm">Example: You can request data deletion by emailing us.</span></li>
          <li>You can contact us for privacy support.</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">4. Changes to Policy</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>This policy may be updated. Continued use of the service means you accept any changes.</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Frequently Asked Questions (FAQ)</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li><b>How is my data protected?</b> <br/> We use encryption and strict access controls to keep your data safe.</li>
          <li><b>Where can I learn more about your terms?</b> <br/> See our <Link href='/terms-of-service' className="text-blue-600 underline">Terms of Service</Link> for more details.</li>
        </ul>
      </section>
    </div>
  );
} 