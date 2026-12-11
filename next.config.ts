import type { NextConfig } from "next";
import { securityHeaders } from "./config/security-headers.mjs";
const staticCheck = process.env.INSIGHTLAB_STATIC_EXPORT === "1";
const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  agentRules: false,
  experimental: { agentUpgrade: false, agentFeedback: false },
  ...(staticCheck
    ? { output: "export" as const, distDir: "work/release/static-build" }
    : {
        headers: async () => [
          {
            source: "/(.*)",
            headers: securityHeaders(process.env.NODE_ENV === "development"),
          },
        ],
      }),
};
export default config;
