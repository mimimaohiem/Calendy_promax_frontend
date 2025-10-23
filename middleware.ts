import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Add paths that should be accessible without authentication
const publicPaths = [
  '/login',
  '/register',
  '/book',
  '/verify-email',
  '/auth/google',
  '/auth/google/callback',
  '/api/auth/google',
  '/api/auth/google/callback',
  '/rating',
  '/rating/',
  '/terms-of-service',
  '/privacy-policy',
  '/landing',
  '/liblink',
  '/event/',
  '/about',
  '/help',
  '/checkin',
];

// Dynamic routes that should be public (liblink pages)
const dynamicPublicPatterns = [
  /^\/[^\/]+$/,  // Match single slug routes like /bius, /username, etc (liblink pages)
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Redirect root path to dashboard if authenticated (ưu tiên admin về /admin)
  if (pathname === '/') {
    const token = request.cookies.get('token');
    if (token) {
      // đọc role từ cookie nếu backend set; nếu không có, vẫn về /dashboard
      const role = request.cookies.get('role')?.value;
      if (role === 'admin') {
        return NextResponse.redirect(new URL('/admin', request.url));
      }
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  // Check if the path is public
  if (publicPaths.some(path => pathname.startsWith(path))) {
    return NextResponse.next();
  }

  // Check if the path matches dynamic public patterns (liblink pages)
  if (dynamicPublicPatterns.some(pattern => pattern.test(pathname))) {
    return NextResponse.next();
  }

  // Cho phép truy cập các file trong thư mục public mà không cần token
  if (pathname.startsWith('/images/')) {
    return NextResponse.next();
  }

  // Kiểm tra token cho các route khác
  const token = request.cookies.get('token');
  const isAuthPage = pathname.startsWith('/auth');
  const isAdminPage = pathname.startsWith('/admin');
  const isDashboardPage = pathname.startsWith('/dashboard');

  // Chặn admin truy cập dashboard - redirect về /admin
  if (isDashboardPage && token) {
    const role = request.cookies.get('role')?.value;
    if (role === 'admin') {
      return NextResponse.redirect(new URL('/admin', request.url));
    }
  }

  // Bảo vệ admin routes - chỉ cho phép admin truy cập
  if (isAdminPage) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    
    const role = request.cookies.get('role')?.value;
    if (role !== 'admin') {
      // Không phải admin → redirect về dashboard ngay lập tức
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // Nếu admin truy cập /admin root → chuyển sang /admin/events
    if (pathname === '/admin') {   
      return NextResponse.redirect(new URL('/admin/events', request.url));
    }
  }

  if (!token && !isAuthPage) {
    return NextResponse.redirect(new URL('/landing', request.url));
  }

  if (token && isAuthPage) {
    const role = request.cookies.get('role')?.value;
    if (role === 'admin') {
      return NextResponse.redirect(new URL('/admin', request.url));
    }
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

// Configure which paths the middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - logo_liblot.png (favicon file)
     * - images (public images)
     */
    '/((?!api|_next/static|_next/image|logo_liblot.png|images).*)',
  ],
}; 