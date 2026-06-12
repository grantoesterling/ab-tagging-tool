/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  images: {
    // src stays media-proxy; Cloudinary fetch loader serves resized URLs from res.cloudinary.com.
    remotePatterns: [
      { protocol: "https", hostname: "media-proxy.artblocks.io", pathname: "/**" },
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/art-blocks/**" },
    ],
  },
};

export default nextConfig;
