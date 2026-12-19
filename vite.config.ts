import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so the build works from any static folder.
  base: './',
  build: {
    // three.js alone is about 600 kB minified.
    chunkSizeWarningLimit: 800,
  },
});
