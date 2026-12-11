import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Domainini bağlayınca burayı kendi adresinle değiştir
export default defineConfig({
  site: 'https://example.com',
  integrations: [sitemap()],
});
