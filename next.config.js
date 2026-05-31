/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    // Nie blokuj builda na Vercel z powodu reguł lintera
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig;
