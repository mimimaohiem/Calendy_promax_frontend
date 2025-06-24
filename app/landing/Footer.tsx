export default function LandingFooter() {
  return (
    <footer className="w-full text-center py-6 bg-gray-100 text-gray-500 text-sm mt-16">
      <div>
        © {new Date().getFullYear()} Liblot. All rights reserved. |
        <a href="/terms-of-service" className="mx-2 hover:underline">Terms</a>|
        <a href="/privacy-policy" className="mx-2 hover:underline">Privacy Policy</a>
      </div>
    </footer>
  );
} 