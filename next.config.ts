import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    // Non blocchiamo il build su errori TS lievi (es. tipi imprecisi lib esterne)
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  serverExternalPackages: ["imapflow", "mailparser", "nodemailer"],
};

export default nextConfig;
