import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Firebase-Anmeldeseiten (/__/auth/…) dürfen nie vom Service Worker beantwortet werden.
      workbox: { navigateFallbackDenylist: [/^\/__\//] },
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'Einkaufsliste',
        short_name: 'Einkauf',
        lang: 'de',
        display: 'standalone',
        background_color: '#0b0b0b',
        theme_color: '#0b0b0b',
        start_url: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
