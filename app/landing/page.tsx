// frontend/app/landing/page.tsx
import Image from "next/image";
import Link from "next/link";
import LandingHeader from "./Header";
import LandingFooter from "./Footer";

export default function LandingPage() {
  return (
    <>
      <LandingHeader />
      <div className="min-h-screen">
        {/* Hero Section */}
        <section className="text-center py-20 px-4">
          <h1 className="text-5xl font-bold mb-4">Liblot - Effortless, Modern Event Planning</h1>
          <p className="text-lg mb-8">Create, manage, and invite friends to your events in just a few clicks. Free to use, fully customizable, perfect for every occasion!</p>
          <Link href="/register" className="bg-blue-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-blue-700 transition">Get Started</Link>
        </section>

        {/* Features Section */}
        <section className="max-w-5xl mx-auto grid md:grid-cols-3 gap-8 py-16 px-4">
          <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center">
            <Image src="/images/QuickEvent.png" width={80} height={80} alt="Create Events" className="rounded-full mb-4" />
            <h3 className="font-bold text-xl mb-2">Quick Event Creation</h3>
            <p className="text-gray-600 text-center">Set up your event, invite friends, and manage your guest list in just a few easy steps.</p>
          </div>
          <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center">
            <Image src="/images/Custom.png" width={80} height={80} alt="Customize Appearance" className="rounded-full mb-4" />
            <h3 className="font-bold text-xl mb-2">Customizable Appearance</h3>
            <p className="text-gray-600 text-center">Tailor your event’s appearance with flexible design options and vibrant themes.</p>
          </div>
          <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center">
            <Image src="/images/RSVP.jpeg" width={80} height={80} alt="RSVP Management" className="rounded-full mb-4" />
            <h3 className="font-bold text-xl mb-2">Easy RSVP Management</h3>
            <p className="text-gray-600 text-center">Track attendees, send updates, and keep your guests informed with ease.</p>
          </div>
        </section>

        {/* Feedback Section */}
        <section className="bg-blue-50 py-16">
          <h2 className="text-3xl font-bold text-center mb-8">What do users say about Liblot?</h2>
          <div className="max-w-3xl mx-auto grid md:grid-cols-2 gap-8 px-4">
            <div className="bg-white rounded-lg shadow p-6">
              <p className="italic">"Liblot đã giúp việc tổ chức tiệc sinh nhật của bạn tôi trở nên cực kỳ dễ dàng và thú vị!"</p>
              <span className="block mt-4 font-semibold">- Minh Anh</span>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <p className="italic">"Beautiful interface, smooth experience, very satisfied!"</p>
              <span className="block mt-4 font-semibold">- Quoc Bao</span>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <p className="italic">"I used Liblot for my company event and it worked flawlessly. Highly recommended!"</p>
              <span className="block mt-4 font-semibold">- Sarah (USA)</span>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <p className="italic">"The RSVP management feature saved me so much time. Love it!"</p>
              <span className="block mt-4 font-semibold">- John (UK)</span>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <p className="italic">"Tôi đã dùng Liblot để tổ chức buổi họp lớp, mọi thứ rất tiện lợi và nhanh chóng."</p>
              <span className="block mt-4 font-semibold">- Hồng Nhung</span>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <p className="italic">"Liblot giúp tôi kết nối bạn bè dễ dàng hơn bao giờ hết!"</p>
              <span className="block mt-4 font-semibold">- Nam Phong</span>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="text-center py-16">
          <h2 className="text-2xl font-bold mb-4">Ready to create your first event?</h2>
          <Link href="/register" className="bg-blue-600 text-white px-8 py-3 rounded-full font-semibold hover:bg-blue-700 transition">Sign Up Free</Link>
        </section>
      </div>
      <LandingFooter/>
    </>
  );
}