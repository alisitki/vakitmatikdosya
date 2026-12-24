import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/api/*': ['./.calendar-data/catalog.json'],
    '/api/download': ['./.calendar-data/*.json.gz'],
  },
};

export default nextConfig;
