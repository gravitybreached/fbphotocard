import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // NOTE: TypeScript build errors are now enforced.
  // Remove this block only if you have intentional type suppressions elsewhere.
  reactStrictMode: true, // Re-enabled: helps surface render bugs early
};

export default nextConfig;
