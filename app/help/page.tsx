import React from "react";
import Link from "next/link";

export const metadata = {
  title: "Help Center - Liblot Support & FAQ",
  description: "Get help with Liblot scheduling platform. Find answers to frequently asked questions, setup guides, and contact support for assistance with booking and calendar integration.",
  keywords: "Liblot help, scheduling support, booking FAQ, calendar integration help, customer support",
  openGraph: {
    title: "Help Center - Liblot Support & FAQ",
    description: "Get help with Liblot scheduling platform. Find answers to frequently asked questions and setup guides.",
    type: "website",
    url: "https://liblot.com/help",
  },
};

export default function HelpPage() {
  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold mb-6 text-center">Help Center</h1>
      <section className="mb-6">
        <p className="mb-2">Welcome to the Liblot Help Center. Find answers to common questions and learn how to make the most of our scheduling platform.</p>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Getting Started</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li><strong>Create an Account:</strong> <Link href="/register" className="text-blue-600 underline">Sign up</Link> with your email or Google account</li>
          <li><strong>Set Up Your Profile:</strong> Add your information and customize your booking page</li>
          <li><strong>Connect Google Calendar:</strong> Sync your availability automatically</li>
          <li><strong>Create Event Types:</strong> Define what services you offer and when you're available</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Frequently Asked Questions</h2>
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold text-lg">How do I create an event type?</h3>
            <p className="text-gray-700">Go to your dashboard, click "Create Event Type", and fill in the details including name, duration, and availability.</p>
          </div>
          <div>
            <h3 className="font-semibold text-lg">Can I integrate with Google Calendar?</h3>
            <p className="text-gray-700">Yes! Liblot seamlessly integrates with Google Calendar and Google Meeting for automatic scheduling and video calls.</p>
          </div>
          <div>
            <h3 className="font-semibold text-lg">How do I manage my bookings?</h3>
            <p className="text-gray-700">All your bookings are visible in your dashboard. You can view, edit, or cancel appointments as needed.</p>
          </div>
          <div>
            <h3 className="font-semibold text-lg">Is my data secure?</h3>
            <p className="text-gray-700">Absolutely. We take data security seriously. Read our <Link href="/privacy-policy" className="text-blue-600 underline">Privacy Policy</Link> for details.</p>
          </div>
          <div>
            <h3 className="font-semibold text-lg">How do I cancel a booking?</h3>
            <p className="text-gray-700">Go to your dashboard, find the booking, and click "Cancel". The client will be automatically notified.</p>
          </div>
        </div>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Contact Support</h2>
        <p className="mb-2">Need more help? Our support team is here to assist you:</p>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>Email: <Link href="mailto:hello@liblot.com" className="text-blue-600 underline">hello@liblot.com</Link></li>
          <li>Response time: Within 24 hours</li>
          <li>Available: Monday to Friday, 9 AM - 6 PM EST</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Legal Information</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li><Link href="/terms-of-service" className="text-blue-600 underline">Terms of Service</Link></li>
          <li><Link href="/privacy-policy" className="text-blue-600 underline">Privacy Policy</Link></li>
        </ul>
      </section>
      <section className="mt-8 text-center">
        <p>Can't find what you're looking for? <Link href="mailto:hello@liblot.com" className="text-blue-600 underline">Send us a message</Link> and we'll get back to you as soon as possible.</p>
      </section>
    </div>
  );
} 