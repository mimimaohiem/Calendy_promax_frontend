"use client";
import React from "react";
// import { Card } from "@/components/common/Card";

export default function TermsOfServicePage() {
  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold mb-6 text-center">Terms of Service</h1>
      <p className="mb-6 text-gray-700 text-center">Last updated: June 20, 2025</p>
      <section className="mb-6">
        <p className="mb-2">Welcome to our booking platform using Google Calendar &amp; Google Meeting. By using our service, you agree to the following terms:</p>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">1. Registration and Account</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>You must provide accurate information when registering an account.</li>
          <li>You are responsible for keeping your login information secure and for all activities under your account.</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">2. Privacy and Security</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>We are committed to protecting your personal information according to our privacy policy.</li>
          <li>You may link your Google account to use calendar sync and Google Meeting features.</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">3. Use of Service</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>Do not use the service for illegal purposes or to harm others.</li>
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
      <section className="mt-8 text-center">
        <p>If you have any questions, please contact our support team.</p>
      </section>
    </div>
  );
} 