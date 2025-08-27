// frontend/app/landing/page.tsx
import Image from "next/image";
import Link from "next/link";
import LandingHeader from "./Header";
import { Button } from "@/components/common/Button";

export default function LandingPage() {
  return (
    <>
      <LandingHeader />
      <div className="min-h-screen text-gray-900 flex flex-col">
        {/* HEADLINE - bg-gray-50 full width */}
        <section className="w-full text-center py-8 px-2 md:py-20 md:px-4">
          <h1 className="text-3xl md:text-5xl font-bold mb-6">Real presence, booked in real time.</h1>
          <p className="text-base md:text-lg mb-2">Someone clicked on your link.</p>
          <p className="text-base md:text-lg mb-2">They expect a page.</p>
          <p className="text-base md:text-lg mb-2">What they find is a person – ready to talk, ready to work.</p>
          <p className="text-base md:text-lg font-semibold mt-6">That’s Liblot – a human handshake.</p>
        </section>

        {/* SECTION 1 – Presence begins here (bg-gray-50 full width) */}
        <section className="w-full bg-gray-50">
          <div className="max-w-3xl mx-auto py-8 px-2 md:py-12 md:px-4">
            <h2 className="text-2xl md:text-3xl font-bold mb-4 text-center">Presence begins here</h2>
            <p className="mb-4 text-base md:text-lg text-center">This isn’t a static showcase. It’s where your skills speak. Where your face, your timing, your energy show up.</p>
            <p className="mb-4 text-base md:text-lg text-center">Your Liblot profile lets people reach you – book you – experience you.</p>
            <p className="mb-4 text-base md:text-lg text-center">Live. Direct. No friction. No layers.</p>
            <p className="mb-4 text-base md:text-lg text-center">Whether you play music, cut hair, teach voice, or coach life – your work lives through you. Liblot puts that “you” in the spotlight.</p>
          </div>
        </section>

        {/* SECTION 2 – Features that move with you (no bg) */}
        <section className="py-8 px-2 md:py-12 md:px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-8">Features that move with you</h2>
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
            <ul className="space-y-4 text-base md:text-lg">
              <li className="flex items-start gap-2"><span className="text-xl">📅</span> <span> <b>Live availability</b> – show exactly when and where you’re open for booking</span></li>
              <li className="flex items-start gap-2"><span className="text-xl">🎥</span> <span> <b>Media-first layout</b> – audio, video, images take the lead</span></li>
              <li className="flex items-start gap-2"><span className="text-xl">📍</span> <span> <b>Location-aware visibility</b> – let people know when you're “in town”</span></li>
              <li className="flex items-start gap-2"><span className="text-xl">📬</span> <span> <b>Instant contact</b> – built-in DM or calendar sync</span></li>
              <li className="flex items-start gap-2"><span className="text-xl">🎫</span> <span> <b>Upcoming sessions & events</b> – workshops, showcases, livestreams</span></li>
            </ul>
            <div className="flex flex-col justify-center text-base md:text-lg text-center md:text-left mt-8 md:mt-0">
              <p className="mb-2">No setup delays. No tech drama. Just clean presence, in motion.</p>
            </div>
          </div>
        </section>

        {/* SECTION 3 – Conversion by connection (bg-gray-50 full width) */}
        <section className="w-full bg-gray-50">
          <div className="max-w-3xl mx-auto py-8 px-2 md:py-12 md:px-4">
            <h2 className="text-2xl md:text-3xl font-bold mb-4 text-center">Conversion by connection</h2>
            <p className="mb-4 text-base md:text-lg text-center">Every element in your Liblot profile is tuned for one thing: Turning curiosity into connection.</p>
            <p className="mb-4 text-base md:text-lg text-center">Your voice builds trust faster than any paragraph.</p>
            <p className="mb-4 text-base md:text-lg text-center">Your timing sets context – when you’re open, where you’ll be.</p>
            <p className="mb-4 text-base md:text-lg text-center">Your updates let people follow your path, not your pitch.</p>
            <p className="mb-4 text-base md:text-lg text-center">Your media invites action: “See it. Hear it. Book it.”</p>
            <p className="mb-4 text-base md:text-lg text-center">It’s not about showing everything. It’s about showing up – with intent and identity.</p>
          </div>
        </section>

        {/* SECTION 4 – Community in action (no bg) */}
        <section className="py-8 px-2 md:py-12 md:px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-8">Community in action</h2>
          <div className="max-w-4xl mx-auto text-base md:text-lg space-y-3">
            <p className="text-center">Thousands of freelancers already use Liblot to:</p>
            <ul className="list-disc list-inside ml-4 space-y-1">
              <li>Accept studio bookings on the fly</li>
              <li>Run 1-on-1 sessions straight from their link</li>
              <li>Turn DM traffic into paid sessions</li>
              <li>Get discovered by presence, not promotion</li>
            </ul>
            <p className="text-center">From indie musicians to event planners, stylists to fitness trainers –<br/>Liblot becomes their place to meet the world.</p>
          </div>
        </section>

        {/* SECTION 5 – For those who show up (bg-gray-50 full width) */}
        <section className="w-full bg-gray-50">
          <div className="max-w-3xl mx-auto py-8 px-2 md:py-12 md:px-4">
            <h2 className="text-2xl md:text-3xl font-bold mb-4 text-center">For those who show up</h2>
            <p className="mb-4 text-base md:text-lg text-center">This is for those who work with hands, minds, and heart.</p>
            <p className="mb-4 text-base md:text-lg text-center">For those who bring their own style into what they do.</p>
            <p className="mb-4 text-base md:text-lg text-center">For those who say “Let’s talk” instead of “Link in bio.”</p>
            <p className="mb-4 text-base md:text-lg text-center">If you’re here to be visible, available, and unforgettable, Liblot is already yours.</p>
          </div>
        </section>

        {/* SECTION 6 – Start now (no bg) */}
        <section className="text-center py-8 px-2 md:py-12 md:px-4 ">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">Start now</h2>
          <p className="mb-4 text-base md:text-lg">Let people reach the real you.<br/>Make every profile visit a handshake.</p>
          <Link href="/register">
            <Button className="w-full max-w-xs mx-auto btn btn-primary" variant="primary" size="lg">
              Get Started
            </Button>
          </Link>
        </section>

        {/* Footer Info (bg-gray-50 full width) */}
        <footer className="w-full text-center bg-gray-50 text-gray-500 text-sm py-6 px-2 md:py-8 md:px-0 border-t border-gray-200">
          <div className="mb-2">Liblot © 2025 · Powered by CIPH</div>
          <div className="mb-2">
            <Link href="" className="hover:underline">About</Link> ·
            <Link href="/terms-of-service" className="hover:underline">Terms</Link> ·
            <Link href="/privacy-policy" className="hover:underline">Privacy</Link> ·
            <Link href="" className="hover:underline">Help</Link>
          </div>
          <div className="mb-2">Contact: <a href="mailto:hello@ciph.co" className="hover:underline">hello@ciph.co</a></div>
          <div>Social: IG · TikTok · Threads</div>
        </footer>
      </div>
    </>
  );
}