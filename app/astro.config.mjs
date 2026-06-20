import { defineConfig } from 'astro/config';

// Lean config — no extra integrations needed for the validation landing.
// Styling uses the Tailwind Play CDN (see index.astro) so npm install stays tiny.
export default defineConfig({
  site: 'https://example.com',
});
