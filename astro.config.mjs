import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Site address
export default defineConfig({
  site: 'https://yardwhim.com',
  integrations: [sitemap()],
});
