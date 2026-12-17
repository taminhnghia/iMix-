#!/bin/bash
set -e
echo "===================================================="
echo "  iMix Browser (imix.asia) - Dong goi iOS (.ipa / Xcode)"
echo "===================================================="
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR/.."
npm install --legacy-peer-deps
npm run build
cd "$SCRIPT_DIR"
npm install --legacy-peer-deps
npm run prepare:dist
if [ ! -d "ios" ]; then
  npx cap add ios
fi
npm run ios:assets
npx cap sync ios
echo ""
echo "[SAN SANG] Dang mo Xcode de ky chung chi va cai truc tiep len iPhone/iPad hoac xuat .ipa..."
npx cap open ios
