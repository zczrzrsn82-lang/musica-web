import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({command}) => {
  if (command === 'build') {
    process.env.NODE_ENV = 'production';
  }
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Injects a 1-year immutable Cache-Control policy into dist/_headers for
      // all static assets emitted in dist/assets (used by Cloudflare Workers
      // Static Assets and compatible static hosts).
      {
        name: 'inject-static-asset-cache-policy',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const distAssetsDir = path.resolve(distDir, 'assets');
          if (!fs.existsSync(distDir) || !fs.existsSync(distAssetsDir)) {
            return;
          }

          const headersPath = path.resolve(distDir, '_headers');
          const cacheHeaderLine = '  Cache-Control: public, max-age=31536000, immutable';
          const assetPolicyBlock = `/assets/*\n${cacheHeaderLine}`;

          let existing = '';
          if (fs.existsSync(headersPath)) {
            existing = fs.readFileSync(headersPath, 'utf8');
          }

          const blocks = existing
            .split(/\r?\n\s*\r?\n/)
            .map((block) => block.trim())
            .filter(Boolean);

          const assetBlockIndex = blocks.findIndex((block) =>
            /^\/assets\/\*\s*$/m.test(block.split(/\r?\n/)[0]?.trim() || '')
          );

          if (assetBlockIndex >= 0) {
            const lines = blocks[assetBlockIndex].split(/\r?\n/);
            const cacheLineIndex = lines.findIndex((line) =>
              /^\s*Cache-Control\s*:/i.test(line)
            );
            if (cacheLineIndex >= 0) {
              lines[cacheLineIndex] = cacheHeaderLine;
            } else {
              lines.push(cacheHeaderLine);
            }
            blocks[assetBlockIndex] = lines.join('\n');
          } else {
            blocks.unshift(assetPolicyBlock);
          }

          fs.writeFileSync(headersPath, `${blocks.join('\n\n')}\n`, 'utf8');
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
