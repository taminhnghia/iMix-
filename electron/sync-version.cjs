const fs = require('fs');
const path = require('path');

const raw = (process.env.RELEASE_VERSION || process.argv[2] || '').trim().replace(/^v/i, '');
if (!raw) {
  console.log('[sync-version] No RELEASE_VERSION provided; keeping existing electron/package.json version.');
  process.exit(0);
}

const pkgPath = path.join(__dirname, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.version = raw;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
console.log(`[sync-version] Synced electron/package.json version -> ${raw}`);
