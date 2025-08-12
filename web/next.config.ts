import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLint errors.
    ignoreDuringBuilds: true,
  },

  // Regular build for now, we'll switch to static later
  // output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true
  },

  // Environment variables
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || '/api',
  },

  // Disable problematic features for static export
  typescript: {
    ignoreBuildErrors: true,
  }
};

export default nextConfig;
