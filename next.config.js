/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { hostname: "**.amazon.com.br" },
      { hostname: "**.mercadolibre.com" },
      { hostname: "**.mlstatic.com" },
      { hostname: "m.media-amazon.com" },
    ],
  },
  turbopack: {
    root: __dirname,
  },
};

module.exports = nextConfig;
