import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
// @ts-expect-error local mjs plugin
import { hadiyatiApiPlugin } from './server/apiPlugin.mjs';

export default defineConfig({
  plugins: [react(), tailwindcss(), hadiyatiApiPlugin()],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'three-engine': ['three'],
          'ui-motion': ['framer-motion', 'canvas-confetti', 'qrcode'],
        },
      },
    },
  },
  server: {
    port: 3000,
    host: true,
    watch: {
      ignored: ['**/data/**', '**/public/uploads/**'],
    },
  },
});
