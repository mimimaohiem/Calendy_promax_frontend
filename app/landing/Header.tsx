import Link from "next/link";

export default function LandingHeader() {
  return (
    <header className="w-full flex items-center justify-between px-8 py-4 bg-white shadow">
      <div className="text-2xl font-bold text-blue-700">Liblot</div>
      <nav className="flex gap-6 items-center">
        <Link href="/login" className="text-gray-700 hover:text-blue-600">Login</Link>
        <Link href="/register" className="bg-blue-600 text-white px-4 py-2 rounded-full font-semibold hover:bg-blue-700 transition">Sign Up</Link>
      </nav>
    </header>
  );
} 