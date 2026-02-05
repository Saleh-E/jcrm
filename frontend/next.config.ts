import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',
  distDir: 'out',
  images: { unoptimized: true },
  basePath: '',  // Keep empty since Frappe handles /jcrm
  assetPrefix: '/assets/jcrm/frontend',
  trailingSlash: true,  // Required for static export routing
};

export default nextConfig;
