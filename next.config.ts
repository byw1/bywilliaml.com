import type { NextConfig } from "next";

const BLOG_URL = "https://bywilliaml.substack.com/archive";

const nextConfig: NextConfig = {
  output: "standalone",
  // Plain 301s, not `permanent: true`. `permanent` emits a 308, and Next adds a
  // `Refresh` header alongside 308 for IE11 — link scanners on social platforms
  // read a Refresh header as a client-side bounce. A bare 301 is the oldest and
  // most universally understood redirect, so every crawler resolves it cleanly.
  async redirects() {
    return [
      { source: "/blog", destination: BLOG_URL, statusCode: 301 },
      // Catches /blog/anything so deep links land on the archive instead of 404.
      { source: "/blog/:path*", destination: BLOG_URL, statusCode: 301 },
      // The blackjack game lived at /coming-soon before it got an honest URL.
      { source: "/coming-soon", destination: "/blackjack", statusCode: 301 },
      // Projects lived at /builds for a day before it moved behind the homepage card.
      { source: "/builds", destination: "/projects", statusCode: 301 },
    ];
  },
  async headers() {
    // Files in public/ keep their names between deploys, so they get a week in
    // the browser rather than forever. Rename a file to replace it instantly.
    return [
      {
        source: "/:path*.(jpg|jpeg|png|webp|avif|svg)",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      },
    ];
  },
  images: {
    // Same week for the resized copies next/image serves.
    minimumCacheTTL: 604800,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
    ],
  },
};

export default nextConfig;
