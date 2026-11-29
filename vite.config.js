import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const page = (file) => fileURLToPath(new URL(file, import.meta.url));

export default defineConfig({
  // Relative base so the build works from any sub-path (e.g. /My-Protfolio/).
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: page('index.html'),
        cv: page('cv.html'),
      },
    },
  },
});
