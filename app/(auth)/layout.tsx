export default function AuthLayout({ children }: { children: React.ReactNode }) {
    return (
      <div className="relative min-h-screen">
        {/* Nền riêng cho auth, có thể là màu trắng, gradient hoặc ảnh khác */}
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 w-full h-full bg-white"
          // hoặc dùng gradient/ảnh khác:
          // style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #e0e7ff 100%)' }}
        />
        <div className="relative z-10">{children}</div>
      </div>
    );
  }