import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const PRECACHE_EXTENSIONS = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.webmanifest',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.svg',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
]);

function collectDistPrecacheAssets(distDir: string): string[] {
  const discovered = new Set<string>(['/', '/index.html']);

  const walk = (dir: string): void => {
    const entries = fs.readdirSync(dir, {withFileTypes: true});
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      const relPath = path.relative(distDir, fullPath).split(path.sep).join('/');

      if (entry.isDirectory()) {
        // Keep /.well-known/assetlinks.json untouched and excluded from SW precache
        if (relPath === '.well-known' || relPath.startsWith('.well-known/')) {
          continue;
        }
        walk(fullPath);
        continue;
      }

      if (relPath === 'sw.js' || relPath === 'precache-manifest.json') {
        continue;
      }

      const ext = path.extname(entry.name).toLowerCase();
      if (PRECACHE_EXTENSIONS.has(ext)) {
        discovered.add('/' + relPath);
      }
    }
  };

  walk(distDir);
  return Array.from(discovered).sort();
}

export default defineConfig(() => {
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
      // Generates precache-manifest.json and injects the actual built app shell
      // (index.html, hashed JS/CSS bundles, manifest, icons) + version hash into dist/sw.js.
      {
        name: 'fafa-sw-precache-manifest',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const distSwPath = path.resolve(distDir, 'sw.js');
          if (!fs.existsSync(distDir) || !fs.existsSync(distSwPath)) {
            return;
          }

          const assets = collectDistPrecacheAssets(distDir);
          const hash = crypto.createHash('sha256');
          for (const assetUrl of assets) {
            hash.update(assetUrl);
            if (assetUrl === '/') continue;
            const filePath = path.resolve(distDir, assetUrl.slice(1));
            if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
              hash.update(fs.readFileSync(filePath));
            }
          }
          const shortHash = hash.digest('hex').slice(0, 8);
          const cacheVersion = `fafa-bakery-v6-${shortHash}`;

          fs.writeFileSync(
            path.resolve(distDir, 'precache-manifest.json'),
            JSON.stringify({version: cacheVersion, assets}, null, 2) + '\n',
            'utf8',
          );

          const swSource = fs.readFileSync(distSwPath, 'utf8');
          const injectedSw = swSource
            .replace(
              /const CACHE_NAME = '[^']+';/,
              `const CACHE_NAME = '${cacheVersion}';`,
            )
            .replace(
              /const BUILD_PRECACHE_ASSETS = \[\];/,
              `const BUILD_PRECACHE_ASSETS = ${JSON.stringify(assets, null, 2)};`,
            );
          fs.writeFileSync(distSwPath, injectedSw, 'utf8');
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      allowedHosts: true as const,
    },
  };
});
