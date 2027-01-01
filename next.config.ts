import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // The Spotify sign-in only works on the loopback address (docs/SETUP.md).
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
