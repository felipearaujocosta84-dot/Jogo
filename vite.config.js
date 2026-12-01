import { defineConfig } from 'vite';
import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// /assets fica na raiz do projeto (estrutura pedida) e é copiada inteira para dist/assets no build.
const copyAssets = () => ({
  name: 'copy-game-assets',
  apply: 'build',
  closeBundle() {
    const src = resolve(__dirname, 'assets');
    // no APK (VITE_NO_HD=1) os GLBs originais 2K ficam de fora: o jogo usa as versões mobile
    const noHd = !!process.env.VITE_NO_HD;
    if (existsSync(src)) cpSync(src, resolve(__dirname, 'dist/assets'), { recursive: true, filter: (f) => !(noHd && (/_All_animation\.glb$/.test(f) || /[\\/]source([\\/]|$)/.test(f))) });
    cpSync(resolve(__dirname, 'manifest.webmanifest'), resolve(__dirname, 'dist/manifest.webmanifest'));
  }
});

export default defineConfig({
  base: './',
  publicDir: false,
  server: { host: true, port: 5173 },
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsDir: 'build',
    chunkSizeWarningLimit: 8000,
    assetsInlineLimit: 0
  },
  plugins: [copyAssets()]
});
