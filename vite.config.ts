/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const BUILD_TIME = new Date().toISOString();

/** Stamps the build date into sitemap.xml as it is copied to dist, so lastmod is never stale. */
function sitemapLastmod(): Plugin {
  return {
    name: 'sitemap-lastmod',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://10krhinooo.github.io/</loc>
    <lastmod>${BUILD_TIME.slice(0, 10)}</lastmod>
  </url>
</urlset>
`,
      });
    },
  };
}

/**
 * Preloads the Latin subset of the display face. The hero name is set in it, so it is the one
 * font whose arrival decides when the first screen settles.
 */
function preloadDisplayFont(): Plugin {
  return {
    name: 'preload-display-font',
    apply: 'build',
    transformIndexHtml(html, ctx) {
      const font = Object.keys(ctx.bundle ?? {}).find((file) =>
        /archivo-latin-wdth-normal-.*\.woff2$/.test(file)
      );
      if (!font) return html;
      return [
        {
          tag: 'link',
          attrs: {
            rel: 'preload',
            href: `/${font}`,
            as: 'font',
            type: 'font/woff2',
            crossorigin: '',
          },
          injectTo: 'head',
        },
      ];
    },
  };
}

// Served from the apex of a GitHub Pages user site, so assets resolve from '/'.
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss(), sitemapLastmod(), preloadDisplayFont()],
  define: {
    __BUILD_TIME__: JSON.stringify(BUILD_TIME),
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  test: {
    environment: 'jsdom',
  },
});
