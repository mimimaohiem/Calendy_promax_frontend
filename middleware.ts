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
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Redirect root path to dashboard if authenticated
  if (pathname === '/') {
    const token = request.cookies.get('token');
    if (token) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  // Check if the path is public
  if (publicPaths.some(path => pathname.startsWith(path))) {
    return NextResponse.next();
  }

  // Cho phép truy cập các file trong thư mục public mà không cần token
  if (pathname.startsWith('/images/')) {
    return NextResponse.next();
  }

  // Kiểm tra token cho các route khác
  const token = request.cookies.get('token');
  const isAuthPage = pathname.startsWith('/auth');

  if (!token && !isAuthPage) {
    return NextResponse.redirect(new URL('/landing', request.url));
  }

  if (token && isAuthPage) {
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