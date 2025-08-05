import React from "react";
import Link from "next/link";

export const metadata = {
  title: "About Liblot - Modern Scheduling Platform",
  description: "Learn about Liblot, a modern scheduling platform that connects people through real-time booking and seamless calendar integration. Discover our mission, values, and commitment to human connection.",
  keywords: "scheduling platform, booking system, calendar integration, Google Calendar, appointment booking",
  openGraph: {
    title: "About Liblot - Modern Scheduling Platform",
    description: "Learn about Liblot, a modern scheduling platform that connects people through real-time booking and seamless calendar integration.",
    type: "website",
    url: "https://liblot.com/about",
  },
};

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold mb-6 text-center">About Liblot</h1>
      <section className="mb-6">
        <p className="mb-2">Liblot is a modern scheduling platform that connects people through real-time booking and seamless calendar integration. We believe in the power of human connection and making every interaction meaningful.</p>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Our Mission</h2>
        <p className="mb-2">To simplify the way people connect, book, and manage their time. We're building a platform where every profile visit becomes a handshake - a real connection between people.</p>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">What We Do</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li>Provide seamless scheduling solutions for individuals and businesses</li>
          <li>Integrate with Google Calendar and Google Meeting for easy management</li>
          <li>Create personalized booking experiences for every user</li>
          <li>Enable real-time availability and instant confirmations</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Our Values</h2>
        <ul className="list-disc pl-6 space-y-1 text-gray-800">
          <li><strong>Human Connection:</strong> Every interaction should feel personal and meaningful</li>
          <li><strong>Simplicity:</strong> Complex scheduling made simple and intuitive</li>
          <li><strong>Reliability:</strong> Dependable service you can count on</li>
          <li><strong>Innovation:</strong> Continuously improving to meet your needs</li>
        </ul>
      </section>
      <section className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Get Started</h2>
        <p className="mb-2">Ready to experience the future of scheduling? <Link href="/register" className="text-blue-600 underline">Sign up today</Link> and start connecting with people in a whole new way.</p>
      </section>
      <section className="mt-8 text-center">
        <p>Have questions? <Link href="mailto:hello@liblot.com" className="text-blue-600 underline">Contact us</Link> or visit our <Link href="/help" className="text-blue-600 underline">Help Center</Link>.</p>
      </section>
    </div>
  );
} 