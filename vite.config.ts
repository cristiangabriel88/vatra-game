import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The website is a small page with everything else beside it: a visitor that only fetches the page (most bots) costs
// almost nothing, and the sounds come down only when they are to be heard. `npm run build:single` packs the whole game
// into one file instead, to play from disk.
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    plugins: single ? [viteSingleFile()] : [],
    publicDir: single ? false : 'public',
    build: { target: 'es2022', chunkSizeWarningLimit: 4000, rollupOptions: { input: single ? 'index.html' : ['index.html', 'stats.html'] } },
  };
});
