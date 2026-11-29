
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const page = (file) => fileURLToPath(new URL(file, import.meta.url));

export default defineConfig({
  base: '/My-Protfolio/',
  build: {
    rollupOptions: {
      input: {
        main: page('index.html'),
        cv: page('cv.html'),
      },
    },
  },
});
