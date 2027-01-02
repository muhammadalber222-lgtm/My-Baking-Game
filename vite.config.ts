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

function resolveBuildVersion(): {version: string; buildTime: string} {
  const now = new Date();
  const buildTime = now.toISOString();
  const pkgPath = path.resolve(__dirname, 'package.json');
  let baseVersion = '1.0.0';
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {version?: string};
    if (pkg.version && pkg.version !== '0.0.0') {
      baseVersion = pkg.version;
    }
  } catch {
    // Fallback to 1.0.0
  }

  const commitSha = (
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    process.env.COMMIT_REF ||
    ''
  )
    .trim()
    .slice(0, 7);

  const deployTag = (process.env.VERCEL_DEPLOYMENT_ID || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(-6);

  const stamp = [
    now.getUTCFullYear().toString().slice(-2),
    String(now.getUTCMonth() + 1).padStart(2, '0'),
    String(now.getUTCDate()).padStart(2, '0'),
    String(now.getUTCHours()).padStart(2, '0'),
    String(now.getUTCMinutes()).padStart(2, '0'),
  ].join('');

  const suffix = commitSha ? (deployTag ? `${commitSha}-${deployTag}` : `${commitSha}`) : stamp;
  return {
    version: `v${baseVersion}-${suffix}`,
    buildTime,
  };
}

function collectDistPrecacheAssets(distDir: string): string[] {
  // Never precache `/` or `/index.html` into static cache — navigations stay strict network-first.
  const discovered = new Set<string>();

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

      if (
        relPath === 'index.html' ||
        relPath === 'sw.js' ||
        relPath === 'precache-manifest.json' ||
        relPath === 'version.json'
      ) {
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

export default defineConfig(({command}) => {
  const {version: buildVersion, buildTime} = resolveBuildVersion();
  const effectiveVersion = command === 'serve' ? 'v1.0.0-dev' : buildVersion;

  return {
    define: {
      __FAFA_APP_VERSION__: JSON.stringify(effectiveVersion),
      __FAFA_BUILD_TIME__: JSON.stringify(buildTime),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Serve /version.json cleanly in local dev mode so update checks never 404
      {
        name: 'fafa-dev-version-endpoint',
        configureServer(server) {
          server.middlewares.use('/version.json', (_req, res) => {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.end(
              JSON.stringify({
                version: effectiveVersion,
                cacheName: 'fafa-bakery-v9-dev',
                buildTime,
              }),
            );
          });
        },
      },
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
      // Generates version.json + precache-manifest.json and injects the actual built static assets
      // (hashed JS/CSS bundles, manifest, icons — excluding index.html) + version/hash into dist/sw.js.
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
          hash.update(effectiveVersion);
          const indexHtmlPath = path.resolve(distDir, 'index.html');
          if (fs.existsSync(indexHtmlPath)) {
            hash.update(fs.readFileSync(indexHtmlPath));
          }
          for (const assetUrl of assets) {
            hash.update(assetUrl);
            if (assetUrl === '/') continue;
            const filePath = path.resolve(distDir, assetUrl.slice(1));
            if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
              hash.update(fs.readFileSync(filePath));
            }
          }
          const shortHash = hash.digest('hex').slice(0, 8);
          const cacheVersion = `fafa-bakery-v9-${effectiveVersion}-${shortHash}`;

          fs.writeFileSync(
            path.resolve(distDir, 'version.json'),
            JSON.stringify(
              {
                version: effectiveVersion,
                cacheName: cacheVersion,
                buildTime,
              },
              null,
              2,
            ) + '\n',
            'utf8',
          );

          fs.writeFileSync(
            path.resolve(distDir, 'precache-manifest.json'),
            JSON.stringify(
              {
                version: effectiveVersion,
                cacheName: cacheVersion,
                buildTime,
                assets,
              },
              null,
              2,
            ) + '\n',
            'utf8',
          );

          const swSource = fs.readFileSync(distSwPath, 'utf8');
          const injectedSw = swSource
            .replace(
              /const APP_VERSION = '[^']+';/,
              `const APP_VERSION = '${effectiveVersion}';`,
            )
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
