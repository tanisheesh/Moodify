import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // AGENTS.md is maintained by hand; next dev must not append to it.
  agentRules: false,
  // The Spotify sign-in only works on the loopback address (docs/SETUP.md).
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
