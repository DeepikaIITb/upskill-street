import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // lets a phone on the same Wi-Fi load the dev version (only affects `npm run dev`)
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  devIndicators: false,
};

export default nextConfig;
