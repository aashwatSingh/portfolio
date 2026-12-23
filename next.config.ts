import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export', // Plain files: there is no server to attack or to keep patched.
  reactStrictMode: true,
  poweredByHeader: false,
};
export default config;
