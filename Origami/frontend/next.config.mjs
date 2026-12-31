/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // "export" writes plain files to out/ for static hosts such as Cloudflare Pages
  output: process.env.STATIC_EXPORT === "true" ? "export" : "standalone",
};

export default nextConfig;
