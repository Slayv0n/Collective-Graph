import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const apiTarget = process.env.VITE_API_TARGET || 'http://localhost:8080';
const siteUrl = (process.env.VITE_SITE_URL || 'http://localhost').replace(/\/+$/, '');

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    svgr(),
    {
      name: 'cograph-site-url',
      transformIndexHtml(html) {
        return html.replaceAll('%SITE_URL%', siteUrl);
      },
      generateBundle() {
        const sitemap = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          `  <url><loc>${siteUrl}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
          `  <url><loc>${siteUrl}/history</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
          `  <url><loc>${siteUrl}/department</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
          '</urlset>',
          '',
        ].join('\n');
        this.emitFile({
          type: 'asset',
          fileName: 'robots.txt',
          source: `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`,
        });
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap });
      },
    },
  ],
  server: {
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
})
