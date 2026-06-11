/** @type {import('next').NextConfig} */
const nextConfig = {
  // Internal throwaway tool: don't let lint/type noise block builds/deploys.
  eslint: { ignoreDuringBuilds: true },
  images: { unoptimized: true },
};

export default nextConfig;
