import { cookies } from "next/headers";
import { Metadata } from "next";
import LandingPage from "./landing/page";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Liblot - Modern Scheduling Platform",
  description: "Liblot is a modern scheduling platform that connects people through real-time booking and seamless calendar integration. Book appointments, manage your time, and connect with others effortlessly.",
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Liblot - Modern Scheduling Platform',
    description: 'Connect people through real-time booking and seamless calendar integration.',
    url: 'https://liblot.com',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Liblot - Modern Scheduling Platform',
    description: 'Connect people through real-time booking and seamless calendar integration.',
  },
};

export default function Home() {
  const token = cookies().get("token");
  if (token) {
    redirect("/dashboard");
  }
  return <LandingPage />;
}
