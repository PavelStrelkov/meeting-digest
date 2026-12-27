import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Собираем самодостаточный сервер: в Docker-образ попадает только он,
  // без node_modules и исходников.
  output: 'standalone',
  poweredByHeader: false,
};

export default nextConfig;
