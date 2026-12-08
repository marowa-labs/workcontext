import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Security headers live in app/lib/security-headers.ts and are set in
  // proxy.ts. headers() runs before redirects and is dropped for unmatched
  // paths on Vercel, so it never reached 404 responses in production. Proxy
  // runs for those requests and Next copies its response headers onto the
  // 404. One list, applied once, including pages that miss a route.
  async redirects() {
    return [
      // The previous marketing site. Product, pricing, and account pages now
      // land on the homepage, which describes the open-source CLI.
      { source: "/features", destination: "/", permanent: true },
      { source: "/pricing", destination: "/", permanent: true },
      { source: "/contact", destination: "/", permanent: true },
      { source: "/login", destination: "/", permanent: true },
      { source: "/dashboard", destination: "/", permanent: true },
      // `:path*` matches the index and any nested path.
      { source: "/solutions/:path*", destination: "/", permanent: true },
      // No blog remains. The changelog is the dated editorial index.
      { source: "/blogs/:path*", destination: "/changelog", permanent: true },
      // The previous marketing site's privacy policy. Current data practices
      // live with the CLI documentation.
      { source: "/legal/privacy", destination: "/docs/privacy", permanent: true },
      // The previous terms described a hosted product with accounts. That
      // product is gone, and there is no terms page. Other retired marketing
      // URLs land on the homepage, which describes the open-source CLI.
      { source: "/legal/terms", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
