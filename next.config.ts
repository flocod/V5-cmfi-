import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ['mysql2', 'web-push'],
  async headers() {
    return [
      {
        source: '/manifest.webmanifest',
        headers: [{ key: 'Content-Type', value: 'application/manifest+json' }],
      },
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cms.cmfidouala.com',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '2368',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '192.168.1.100',
        port: '',
        pathname: '/**', // Autorise tous les chemins
      },
      {
        protocol: 'http',
        hostname: '192.168.1.171',
        port: '',
        pathname: '/**', // Autorise tous les chemins
      },
      {
        hostname: 'picsum.photos',
      },
      {
        hostname: '192.168.1.118',
      },
      {
        hostname: 'taramoney.dklo.co',
      },
      {
        hostname: 'www.dklo.co',
      },
      {
        hostname: 'dklo.co',
      },
      {
        hostname: 'overhaughtily-uninsulting-myla.ngrok-free.dev',
      },
      {
        protocol: 'https',
        hostname: 'overhaughtily-uninsulting-myla.ngrok-free.dev',
        port: '',
        pathname: '/**', // Autorise tous les chemins
      },
      {
        protocol: 'http',
        hostname: '192.168.1.100',
        port: '8080', // Spécifie le port explicitement
        pathname: '/**', // Autorise tous les chemins
      },
      {
        protocol: 'http',
        hostname: '192.168.1.118',
        port: '8080', // Spécifie le port explicitement
        pathname: '/**', // Autorise tous les chemins
      },
      {
        protocol: 'https',
        hostname: 'taramoney.dklo.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'www.dklo.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'dklo.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'www.stripe.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'stripe.com',
        port: '',
        pathname: '/**',
      },
    ],

  },
};

export default nextConfig;
