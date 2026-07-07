/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '5mb', // allow larger payloads for voice input (audio blobs)
    },
  },
};

export default nextConfig;
