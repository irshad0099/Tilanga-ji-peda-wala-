/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // AVIF is ~20–30% smaller than WebP for the same photo; browsers that
    // can't show it get WebP.
    formats: ["image/avif", "image/webp"],
    // Optimised photos rarely change, so let browsers/CDN keep them a month.
    minimumCacheTTL: 2678400,
  },
  // Basic browser safety on every page: no framing by other sites
  // (clickjacking), no MIME guessing, and only our origin in the Referer to
  // other sites. HSTS is already added by Vercel.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
