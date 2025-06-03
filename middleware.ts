import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Add paths that should be accessible without authentication
const publicPaths = [
  '/login',
  '/register',
  '/book',
  '/auth/google',
  '/auth/google/callback',
  '/api/auth/google',
  '/api/auth/google/callback'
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

  // Check if user is authenticated
  const token = request.cookies.get('token');
  if (!token) {
    // Redirect to login if not authenticated
    const url = new URL('/login', request.url);
    url.searchParams.set('from', pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

// Configure which paths the middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - api routes
     */
    '/((?!_next/static|_next/image|favicon.ico|public|api).*)',
  ],
}; 