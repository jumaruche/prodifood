import type { NextConfig } from "next";

export const cabecalhos = [
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const config: NextConfig = {
  poweredByHeader: false,
  images: { qualities: [75, 90] },
  async headers() {
    return [{ source: "/:path*", headers: cabecalhos }];
  },
};

export default config;
