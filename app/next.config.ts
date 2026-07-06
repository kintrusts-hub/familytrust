import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfkit (and its fontkit dependency) use Node-specific patterns that
  // Turbopack's Server Components bundler chokes on — load them via native
  // require instead of bundling.
  serverExternalPackages: ["pdfkit", "fontkit"],
};

export default nextConfig;
