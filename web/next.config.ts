import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLint errors.
    ignoreDuringBuilds: true,
  },

  // Static export configuration for ISPConfig deployment
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true
  },

  // Environment variables
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api',
  },

  // Disable server-side features for static export
  experimental: {
    missingSuspenseWithCSRBailout: false,
  }
};

export default nextConfig;
