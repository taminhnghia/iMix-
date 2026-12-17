# iMix Browser (imix.asia) — Bộ Cài Đặt Di Động Android (.apk) & iOS (.ipa / PWA)

Thư mục `mobile/` đóng gói **iMix Browser v2.1.0** thành ứng dụng gốc cho **Android (`.apk`)** và **iOS (`.ipa`)** bằng **Capacitor 6**, tự động đồng bộ giao diện live từ `https://imix.asia` kèm bộ biểu tượng Adaptive Icon / AppIcon sắc nét.

## 1. Cách nhanh nhất (Không cần máy tính / Không cần App Store)
- **Android**: Mở `https://imix.asia` bằng Chrome → bấm biểu tượng **Cài đặt** trên thanh công cụ (hoặc Menu `⋮` → *Cài đặt ứng dụng*).
- **iPhone / iPad (iOS)**: Mở `https://imix.asia` bằng Safari → chạm **Chia sẻ** → **Thêm vào Màn hình chính**.

## 2. Đóng gói file cài đặt `.apk` (Android) & `.ipa` (iOS) tự động trên GitHub Actions
1. Đẩy mã nguồn lên GitHub → mở tab **Actions** → chọn **Build iMix Browser Installers (Win · Mac · Android · iOS)**.
2. Bấm **Run workflow**, chọn `all` (hoặc `android` / `ios`).
3. Tải trực tiếp file thành phẩm ở mục **Artifacts** (hoặc **Releases** khi gắn tag `v2.1.0`):
   - `iMix-Browser-v2.1.0-Android.apk` (cài trực tiếp lên mọi điện thoại Android)
   - `iMix-Browser-v2.1.0-iOS.ipa` (cài lên iPhone/iPad qua AltStore, Sideloadly hoặc ký lại bằng Xcode / TestFlight)

## 3. Đóng gói cục bộ trên máy cá nhân
```bash
# Bước 1: Build bản web production ở thư mục gốc
npm install --legacy-peer-deps
npm run build

# Bước 2: Vào thư mục mobile/ và cài Capacitor
cd mobile
npm install --legacy-peer-deps
npm run prepare:dist

# Android (.apk) — cần Java 17 + Android SDK
npx cap add android
npm run android:assets
npx cap sync android
cd android && ./gradlew assembleDebug

# iOS (.ipa / Xcode) — cần máy Mac + Xcode 15+
npx cap add ios
npm run ios:assets
npx cap sync ios
npx cap open ios
```
