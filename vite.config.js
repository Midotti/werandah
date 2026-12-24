import { defineConfig } from 'vite';
import fs from 'fs';
const pages = ['', 'en/'].flatMap((l) => ['', 'menu/', 'brunch/', 'contact/'].map((p) => l + p + 'index.html')).concat('404.html');
// En développement : la page lab.html enregistre les images d'attente rendues par la scène
const save = { name: 'save', configureServer(s) { s.middlewares.use('/__save', (q, r) => { const n = new URL(q.url, 'http://x').searchParams.get('n'); if (q.method !== 'POST' || !/^[\w-]+$/.test(n || '')) { r.statusCode = 400; return r.end(); } const b = []; q.on('data', (d) => b.push(d)).on('end', async () => { const sharp = (await import('sharp')).default; await sharp(Buffer.concat(b)).webp({ quality: 74 }).toFile(`public/img/${n}.webp`); r.end('ok'); }); }); } };
export default defineConfig({ base: './', appType: 'mpa', plugins: [save], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900, rollupOptions: { input: pages } } });
