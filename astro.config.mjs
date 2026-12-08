// @ts-check
import { defineConfig } from 'astro/config';
import rehypeArabic from './src/lib/rehype-arabic.mjs';

// GitHub Actions-এ BASE_PATH স্বয়ংক্রিয়ভাবে রিপোজিটরির নাম থেকে বসানো হয় (যেমন /sahaj-nahu-sarf)।
// username.github.io নামের রিপোজিটরি বা Cloudflare Pages-এ BASE_PATH খালি থাকবে, তখন '/'।
const base = process.env.BASE_PATH || '/';
const site = process.env.SITE_URL || undefined;

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: { format: 'directory' },
  markdown: {
    rehypePlugins: [rehypeArabic],
  },
});
