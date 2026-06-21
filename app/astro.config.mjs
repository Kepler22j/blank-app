import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

// Hybrid: pages stay static (fast); API routes opt into SSR with `export const prerender = false`.
// Adapter = @astrojs/node for local/VPS. Swap for @astrojs/vercel|netlify|cloudflare at deploy time.
export default defineConfig({
  site: 'https://worksboon.com',
  output: 'hybrid',
  adapter: node({ mode: 'standalone' }),
});
