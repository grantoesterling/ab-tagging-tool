/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "media-proxy.artblocks.io", pathname: "/**" },
      { protocol: "https", hostname: "artblocks-mainnet.s3.amazonaws.com", pathname: "/**" },
      { protocol: "https", hostname: "core-api.artblocks.io", pathname: "/**" },
    ],
  },
};

export default nextConfig;
