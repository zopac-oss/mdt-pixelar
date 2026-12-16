import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Plusieurs photos envoyées d'un coup (Vercel accepte 4,5 Mo par requête)
    serverActions: { bodySizeLimit: "4mb" },
  },
  async headers() {
    // Dictionnaire du correcteur : gardé une semaine par le navigateur
    return [{ source: "/dict/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] }];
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
