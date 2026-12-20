import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'inline-app-shell-styles',
        apply: 'build',
        enforce: 'post',
        generateBundle: {
          order: 'post',
          handler(_options, bundle) {
            const html = bundle['index.html'];
            if (html?.type !== 'asset' || typeof html.source !== 'string') {
              this.error('Could not locate the app shell during the build.');
            }
            let inlined = false;
            html.source = html.source.replace(
              /<link\b[^>]*rel="stylesheet"[^>]*href="\/(assets\/[^"]+\.css)"[^>]*>/g,
              (tag, file) => {
                const css = bundle[file];
                if (css?.type !== 'asset' || typeof css.source !== 'string') return tag;
                // The generated shell stylesheet is self-contained. Never inline
                // CSS that relies on paths relative to its original asset URL.
                if (/<\/style|@import|url\(\s*['"]?(?![a-z][a-z0-9+.-]*:|\/|#)[^'")\s]/i.test(css.source)) {
                  this.error('Expected a self-contained stylesheet for the app shell.');
                }
                inlined = true;
                return `<style id="evren-app-styles">${css.source}</style>`;
              },
            );
            if (!inlined) this.error('Could not inline the app shell stylesheet.');
          },
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icons/evrenim-orbit.svg', 'icons/evrenim-orbit-180.png'],
        manifest: {
          id: '/',
          name: 'Dijital Evrenim',
          short_name: 'Evrenim',
          lang: 'tr',
          description: 'Bilgiden düşünceye, düşünceden hayata — kişisel bilgi, bilim, kültür ve yaşam ekosistemi.',
          theme_color: '#10151E',
          background_color: '#10151E',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/icons/evrenim-orbit-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/evrenim-orbit-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/evrenim-orbit-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          navigateFallbackDenylist: [/^\/api(?:\/|$)/, /^\/(?:komuta\/?)?(?:\?|$)/],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          runtimeCaching: [
            {
              // Avoid serving stale HTML at either main entry point. The
              // same-version precached shell still works without a connection.
              urlPattern: ({ request, url, sameOrigin }) =>
                sameOrigin && request.mode === 'navigate' && /^\/(?:komuta\/?)?$/.test(url.pathname),
              handler: 'NetworkOnly',
              options: {
                fetchOptions: { cache: 'no-cache' },
                precacheFallback: { fallbackURL: '/index.html' },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
