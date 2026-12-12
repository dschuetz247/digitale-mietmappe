import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // next-auth (and its @auth/core dependency) ship ESM-only. This is
  // also what next/jest reads to decide which node_modules to
  // transform for tests -- without it, Jest's CJS runtime can't
  // require() either package at all.
  transpilePackages: ["next-auth", "@auth/core"],
};

export default nextConfig;
