import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // lets you open the dev server from another device on the home network
  allowedDevOrigins: ["192.168.*.*"],
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    agentUpgrade: false,
    // everything behind login renders in the browser only (the session lives in
    // storage), so only check routes that opt in with `export const instant`
    instantInsights: { validationLevel: "manual-warning" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
