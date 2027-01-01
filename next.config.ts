import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  images: { unoptimized: true },
  turbopack: { root: process.cwd() },
  agentRules: false,
  // Permet de tester le site sur un téléphone connecté au même Wi-Fi
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  experimental: { globalNotFound: true, agentUpgrade: false },
  async redirects() {
    return [
      { source: "/", destination: "/fr", permanent: false },
      // Anciennes adresses du site
      { source: "/staff", destination: "/fr/equipe", permanent: true },
      { source: "/programmes", destination: "/fr/programmes", permanent: true },
      { source: "/about", destination: "/fr/a-propos", permanent: true },
      { source: "/now-playing", destination: "/fr/direct", permanent: true },
    ];
  },
};

export default config;
