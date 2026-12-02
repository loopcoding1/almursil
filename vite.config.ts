import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
// @ts-expect-error local mjs plugin
import { hadiyatiApiPlugin } from './server/apiPlugin.mjs';

export default defineConfig({
  plugins: [react(), tailwindcss(), hadiyatiApiPlugin()],
  server: {
    port: 3000,
    host: true,
    watch: {
      ignored: ['**/data/**', '**/public/uploads/**'],
    },
  },
});
