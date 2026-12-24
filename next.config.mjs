/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.BUILDTOGETHER_DIST_DIR || ".next",
  poweredByHeader: false,
  devIndicators: false,
  reactStrictMode: true
};

export default nextConfig;
