"use client";

import React from "react";
import Link from "next/link";
// import { Card } from "@/components/common/Card";s

export default function TermsOfServicePage() {
  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold mb-6 text-center">Terms of Service</h1>
      <p className="mb-6 text-gray-700 text-center">Last updated: June 20, 2025</p>
      <section className="mb-6">
        <p className="mb-2">Welcome to our booking platform using Google Calendar &amp; Google Meeting. By using our service, you agree to the following terms. For privacy details, see our <Link href='/privacy-policy' className="text-blue-600 underline">Privacy Policy</Link>. Need help? Visit our <Link href='/' className="text-blue-600 underline">Home</Link> </p>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">1. Registration and Account</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>You must provide accurate information when registering an account. <br/> <span className="text-gray-500 text-sm">Example: Using a fake email may result in account suspension.</span></li>
          <li>You are responsible for keeping your login information secure and for all activities under your account.</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">2. Privacy and Security</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>We are committed to protecting your personal information according to our <Link href='/privacy-policy' className="text-blue-600 underline">privacy policy</Link>.</li>
          <li>You may link your Google account to use calendar sync and Google Meeting features. <br/> <span className="text-gray-500 text-sm">Example: When you connect Google, we only access your calendar for booking purposes.</span></li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">3. Use of Service</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>Do not use the service for illegal purposes or to harm others. <br/> <span className="text-gray-500 text-sm">Example: Spamming or phishing is strictly prohibited.</span></li>
          <li>Do not attempt unauthorized access, interfere with, or disrupt the system.</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">4. Intellectual Property</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>All content, software, and materials belong to the platform or its licensors.</li>
          <li>Do not copy, distribute, or reuse without permission.</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">5. Limitation of Liability</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>We are not responsible for incidents beyond our control or caused by third parties.</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">6. Changes to Terms</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>Terms may be updated. Continued use of the service means you accept any changes.</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Frequently Asked Questions (FAQ)</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li><b>What happens if I violate the Terms?</b> <br/> Your account may be suspended or terminated depending on the severity of the violation.</li>
          <li><b>Where can I find more legal information?</b> <br/> See our <Link href='/privacy-policy' className="text-blue-600 underline">Privacy Policy</Link> for more details.</li>
        </ul>
      </section>
    </div>
  );
} 