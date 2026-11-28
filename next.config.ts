import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  serverExternalPackages: ["better-sqlite3"],
  // Every route in this app reads the session cookie and SQLite per request,
  // so the static shell Cache Components builds would never contain data.
  cacheComponents: false,
  experimental: {
    serverActions: {
      // Four photos at up to 3 MB each, plus the rest of the form.
      bodySizeLimit: "16mb",
    },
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
