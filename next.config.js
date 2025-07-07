/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['localhost'],
    unoptimized: true,
  },
  // Thêm cấu hình để cho phép truy cập static files
  async headers() {
    return [
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },

  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'calendy-promax-frontend-git-main-dannys-projects-1f72fd66.vercel.app',
          },
        ],
        destination: 'https://www.liblot.com/:path*',
        permanent: true, 
      },
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'liblot.com',
          },
        ],
        destination: 'https://www.liblot.com/:path*',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.liblot.com',
          },
          {
            type: 'protocol',
            value: 'http',
          },
        ],
        destination: 'https://www.liblot.com/:path*',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'liblot.com',
          },
          {
            type: 'protocol',
            value: 'http',
          },
        ],
        destination: 'https://www.liblot.com/:path*',
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;