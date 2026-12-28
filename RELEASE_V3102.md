# V3.10.2 — Desktop UI/UX & Brand Parity

Baseline V3.10.1. Thay đổi UI chủ yếu trên desktop từ 761px, giữ mobile bottom sheet và hành động hủy bên trái, xác nhận bên phải.

- Logo Z hiện tại được dùng bằng URL riêng /brand-v3102/ cho header, rail, splash, favicon, iOS/PWA; tăng cache version và giữ asset cũ để không phá phiên còn mở.
- Desktop Upload: bỏ stepper trùng, repo/branch rõ, vùng kéo thả ZIP, source download, repo shortcuts, advanced options. Sau phân tích chỉ một nút mở lại Review.
- Review lớn ở giữa, confirm/mismatch/success co theo nội dung; giới hạn chiều cao và cuộn nội dung.
- Activity: bước thực tế, hiệu ứng active, trạng thái chờ Review/sai dự án riêng, không hiện thanh 100% khi chưa Push.
- History/Settings: panel desktop đồng nhất, giữ Branches/PR, rollback, theme, GitHub access, profiles, Quick Edit, dashboard.
- Không đổi API, server-side identity guard, consent, Git upload, Vercel workflow hoặc env. Không cần migration mới.
- Bổ sung lockfile theo dependency thực tế cài được trong môi trường. Xem README.

## Kiểm thử
568/568 Node tests; production build Next.js 16.5.3 thành công. Kiểm thử trình duyệt local dùng GitHub API mô phỏng, không thực hiện ghi repository thật. Chi tiết ở QA_CHECKLIST_V3102.md.
