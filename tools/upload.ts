// Makes the folder to drag into Netlify by hand (`npm run upload`). It holds the source and not the built site, because
// Netlify only sets up the statistics functions when it builds the site itself; everything it does not need stays out.
import { cpSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..'), out = join(root, 'netlify-upload');
const PARTS = ['src', 'public', 'netlify', 'index.html', 'stats.html', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts', 'netlify.toml'];
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const p of PARTS) cpSync(join(root, p), join(out, p), { recursive: true });
const size = (p: string): number => (statSync(p).isDirectory() ? readdirSync(p).reduce((a, f) => a + size(join(p, f)), 0) : statSync(p).size);
console.log(`Drag this folder into Netlify, on the project's Deploys page (${(size(out) / 1e6).toFixed(1)} MB):\n${out}`);
