# Zipverra Pro v3.9.19 — Vercel Blob OIDC Compatibility Fix

Baseline: ZIP V3.9.18 Durable Background Push do người dùng cung cấp. Không dùng source V3.9.19–V3.9.21 đã rollback.

## Thay đổi
- Pin SDK `@vercel/blob` 2.9.0. OIDC dùng `handleUploadPresigned`, `issueSignedToken` và `uploadPresigned`; legacy giữ `handleUpload` và `upload`.
- Khi có cả `BLOB_STORE_ID` và `BLOB_WEBHOOK_PUBLIC_KEY`, server chọn OIDC; nếu không có cấu hình OIDC đầy đủ, chấp nhận token cũ khi có. SDK tự lấy credential OIDC ở runtime trên Vercel. Không khai báo token giả hay hardcode credential.
- Ticket ràng buộc user, repo, đường dẫn, SHA, kích thước; presigned delegation chỉ có quyền put trên đường dẫn tạm đã xác nhận, không cho ghi đè, giới hạn MIME và thời hạn tối đa 5 phút. Callback OIDC không cần thiết vì finalize vẫn yêu cầu xác thực và ticket; callback nếu gửi được SDK kiểm chữ ký.
- Finalize, discard và cron cleanup dùng cùng chính sách xác thực. Không mở Blob public. Giữ giới hạn file 20 MiB, direct upload <=3 MB, ZIP 120/200 MiB, giao diện và luồng foreground Git blob upload / background Commit-Verify-PR của v3.9.18.

## Deploy
1. Push toàn bộ source vào repository của Zipverra. Không phải repo LUPVEX.
2. Giữ Private Blob `zipverra-hv-blob` kết nối project `zipverra-hv` trong Production và Preview. Xác nhận `BLOB_STORE_ID` và `BLOB_WEBHOOK_PUBLIC_KEY` trong đúng environment; không tạo `BLOB_READ_WRITE_TOKEN` nếu không có giá trị. OIDC phải hoạt động tại runtime. Giữ nguyên GitHub App/SESSION_SECRET và CRON_SECRET nếu có.
3. Vercel cài dependencies mới và redeploy. Làm mới PWA để nhận v3.9.19.
4. Thử ZIP LUPVEX chứa file >3 MB, Review, Push và kiểm tra SHA/Verify. Không thu hồi token cũ trước khi xác minh thành công và kiểm tra các ứng dụng khác dùng chung store.

## Kiểm thử và giới hạn
- `npm test`: 540/540 pass, gồm 7 test mới kiểm tra config, delegation, lựa chọn transport và wiring; SDK calls được mô phỏng hoặc kiểm tra source, không gọi Vercel thật.
- npm install thất bại vì DNS `EAI_AGAIN registry.npmjs.org`; `npm run build` không chạy được do thiếu Next.js/dependencies. Không xác nhận production build thành công.
- Chưa thử Vercel Blob OIDC live, GitHub push live hoặc browser thật. Vercel Preview là bước xác minh bắt buộc trước production.
- API SDK đối chiếu source công khai tag @vercel/blob@2.9.0 và tài liệu chính thức Vercel OIDC (2026-06-01). Không migration DB, không có file SQL.

Tham khảo: https://vercel.com/changelog/vercel-blob-now-supports-oidc-authentication
