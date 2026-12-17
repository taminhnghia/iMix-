const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const srcDist = path.resolve(rootDir, 'dist');
const dstDist = path.resolve(__dirname, 'dist');
const resourcesDir = path.resolve(__dirname, 'resources');

if (!fs.existsSync(srcDist)) {
  console.error('[iMix Mobile] Missing ../dist directory. Run "npm run build" in project root first.');
  process.exit(1);
}

fs.rmSync(dstDist, { recursive: true, force: true });
fs.cpSync(srcDist, dstDist, { recursive: true });

fs.mkdirSync(resourcesDir, { recursive: true });

const iconSrc = path.resolve(rootDir, 'public', 'pwa-512x512.png');
const maskableSrc = path.resolve(rootDir, 'public', 'pwa-maskable-512x512.png');

if (fs.existsSync(iconSrc)) {
  fs.copyFileSync(iconSrc, path.join(resourcesDir, 'icon.png'));
  fs.copyFileSync(iconSrc, path.join(resourcesDir, 'icon-only.png'));
  fs.copyFileSync(iconSrc, path.join(resourcesDir, 'splash.png'));
  fs.copyFileSync(iconSrc, path.join(resourcesDir, 'splash-dark.png'));
}
if (fs.existsSync(maskableSrc)) {
  fs.copyFileSync(maskableSrc, path.join(resourcesDir, 'icon-foreground.png'));
}

console.log('[iMix Mobile] Prepared dist/ & native icon resources for Android/iOS successfully.');
