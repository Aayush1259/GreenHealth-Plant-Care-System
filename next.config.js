/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Photos reach the AI flows as data URLs; the default 1 MB limit rejected most
  // phone photos. src/ai/guard.ts caps images at 5 MB, so allow a little more.
  experimental: {
    serverActions: { bodySizeLimit: '6mb' },
  },
  images: {
    // Only the hosts the app actually loads images from
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'images.pexels.com' },
      { protocol: 'https', hostname: 'api.dicebear.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
    ],
  },
  // Handlebars (pulled in by Genkit) uses require.extensions, which webpack warns about
  webpack: (config) => {
    config.ignoreWarnings = [
      { module: /node_modules\/handlebars\/lib\/index\.js/ },
      { message: /require\.extensions is not supported by webpack/ },
    ];
    return config;
  },
  headers: async () => [
    {
      source: '/(.*)',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
        // Google sign-in opens a popup, so keep opener access for popups only.
        { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
        // Directives that cannot break Firebase or Cloudinary: no plugins, no framing,
        // no <base> hijacking, forms only to this site, upgrade any http request.
        {
          key: 'Content-Security-Policy',
          value: "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; upgrade-insecure-requests",
        },
      ],
    },
  ],
};

module.exports = nextConfig;
