import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow iframe embedding in Framer (and anywhere else)
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "ALLOWALL" },
          { key: "Content-Security-Policy", value: "frame-ancestors *" },
        ],
      },
    ];
  },

  // TalkingHead uses computed dynamic import() for lip-sync modules
  // which Turbopack can't resolve. Configure turbopack to allow this.
  turbopack: {},

  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Suppress warnings for TalkingHead's computed dynamic import()
      config.module.exprContextCritical = false;
    }
    return config;
  },
};

// Conditionally enable bundle analysis via ANALYZE=true
let exportedConfig: NextConfig = nextConfig;
if (process.env.ANALYZE === "true") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const withBundleAnalyzer = require("@next/bundle-analyzer")({ enabled: true });
  exportedConfig = withBundleAnalyzer(nextConfig);
}

export default exportedConfig;
