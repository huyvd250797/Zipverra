# Desktop QA — V3.10.2

- [x] Đồng bộ version package, lock, public API, PWA cache, header và settings.
- [x] Bộ Node regression: 568/568.
- [x] Production build Next.js.
- [x] Chromium local (API mock): 1440×900, 900×720, 390×844; chọn repo, chọn ZIP, phân tích Web Worker, Review đóng/mở lại, xác nhận, chọn nhầm dự án, điều hướng Activity/History/Settings.
- [ ] GitHub/Vercel production thật, file lớn OIDC, PR, rollback, mạng gián đoạn và thực tế iPhone/Safari/PWA: cần kiểm tra Preview.
- [x] Chromium mock API: chuyển Dark → Light, upload Git blobs (SHA tính từ fixture thật), chạy background job mô phỏng, xem bước active, success chỉ sau verified outcome, đóng/mở lại success tại cả 3 kích thước.
- [x] Kiểm tra ảnh chụp modal PC và bottom sheet mobile; chỉnh khoảng trắng modal desktop. Chỉnh màu chữ thông báo server đã nhận job ở Light mode.

Tái chạy browser test: cài Python Playwright và Chromium ở môi trường QA, chạy app local tại 127.0.0.1:3186, chạy `CHROMIUM_PATH=/path/to/chromium python qa/desktop-parity-v3102.py`. Toàn bộ API GitHub được chặn/mô phỏng trong browser context; không dùng tài khoản hay repo production.
