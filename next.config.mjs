/** @type {import('next').NextConfig} */
const isCapacitorBuild = process.env.CAPACITOR_BUILD === 'true';

const nextConfig = isCapacitorBuild
  ? {
      distDir: 'out',
      output: 'export',
      trailingSlash: true,
      env: {
        NEXT_PUBLIC_CAPACITOR_APP: 'true',
      },
      images: {
        unoptimized: true,
      },
    }
  : {
      async headers() {
        return [
          {
            source: '/:path*',
            headers: [
              { key: 'X-Content-Type-Options', value: 'nosniff' },
              { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
              {
                key: 'Strict-Transport-Security',
                value: 'max-age=31536000; includeSubDomains; preload',
              },
            ],
          },
        ];
      },
      async rewrites() {
        const backendUrl =
          process.env.BACKEND_API_URL || 'https://delivery.empireplazakochi.com';
        return [
          {
            source: '/api/:path*',
            destination: `${backendUrl}/api/:path*`,
          },
        ];
      },
    };

export default nextConfig;