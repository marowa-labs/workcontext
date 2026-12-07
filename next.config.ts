import type { NextConfig } from "next";

// The docs and homepage are static. Next.js injects inline bootstrap scripts,
// and the homepage scene sets style attributes through Framer Motion. A nonce
// policy would force every page to render dynamically, so inline sources stay
// allowed and every other origin, frame, and plugin is blocked.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "frame-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: [
      "camera=()",
      "microphone=()",
      "geolocation=()",
      "payment=()",
      "usb=()",
      "accelerometer=()",
      "gyroscope=()",
      "magnetometer=()",
      "browsing-topics=()",
    ].join(", "),
  },
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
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
    ];
  },
};

export default nextConfig;
