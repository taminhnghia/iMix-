# iMix Browser (imix.asia) — Phiên bản Desktop (Electron + Chromium)

Phiên bản Desktop giúp **iMix Browser** sử dụng **nhân Chromium (`<webview>`) chạy trực tiếp trên Windows / macOS / Linux**, mở mượt **100% mọi trang web** (Facebook, Messenger, Shopee, TikTok, Gmail, ChatGPT, Netflix, ngân hàng...) với đầy đủ cookie đăng nhập cục bộ, chặn quảng cáo cấp mạng và toàn bộ tiện ích Pro của iMix (Split View, Reader Mode + Bionic, Highlight, Dịch nhanh, Zing MP3, Ghi chú, Chụp màn hình & Chú thích Pro, Đồng bộ đám mây).

## Cách chạy nhanh trên máy tính (3 bước)

Yêu cầu: Máy tính đã cài **Node.js 20+**.

```bash
# Bước 1: Cài thư viện chính ở thư mục gốc dự án
npm install

# Bước 2: Cài Electron ở thư mục electron/
cd electron
npm install

# Bước 3: Chạy iMix Browser Desktop!
npm start
```

## Đóng gói file cài đặt `.exe` (Windows) hoặc `.dmg` (macOS)

```bash
# Build giao diện web trước ở thư mục gốc
npm run build

# Vào thư mục electron/ và xuất bộ cài
cd electron
npm run build:win   # Xuất file cài đặt iMix-Browser-Setup-2.1.0.exe trong electron/release/
npm run build:mac   # Xuất file cài đặt iMix-Browser-2.1.0-arm64.dmg trong electron/release/
```
