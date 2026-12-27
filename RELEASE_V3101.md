# V3.10.1 — Streamlined Push & Project Identity Protection

Baseline: V3.10.0. Giữ logo, màu Navy/Cyan, OIDC và cơ chế Workflow hiện có. Không migration hoặc biến môi trường mới.

- Xác nhận Push chung; chỉ yêu cầu consent riêng khi có rủi ro thông tin nhạy cảm hoặc xóa file. Không bỏ qua kiểm tra GitHub hoặc bảo mật phía server.
- Review gọn, timeline dọc với pulse/ripple tại bước đang chạy, phần trăm theo giai đoạn đo được; server xử lý commit/verify không có telemetry chi tiết thì hiển thị trạng thái chờ.
- Khi GitHub xác minh thành công, mở success bottom sheet (mobile) hoặc modal (PC), không mở lặp cùng kết quả trong phiên; đóng và mở lại từ Activity. Push bản tiếp theo giữ repo/branch.
- Đọc metadata nhận diện từ package, manifest, HTML, README; kết hợp tên ZIP/repo, đường dẫn đặc trưng và fingerprint. Khác dự án rõ ràng bị chặn; chưa đủ bằng chứng không được coi là đã xác minh danh tính. Đổi repo giữ ZIP, phân tích lại.
- Server đọc metadata Git blobs được chọn để commit và snapshot đích trước khi tạo tree/commit/ref. Guard không có toàn bộ ZIP phía server và không thể bảo đảm phát hiện patch thiếu metadata. Đổi thương hiệu hợp lệ có thể cần xử lý thủ công khi guard chặn.
- Chỉ khóa thiết bị sau khi Activity xác nhận server đã nhận job; giai đoạn upload blobs vẫn cần thiết bị hoạt động.

## QA

564/564 Node tests đạt. Fixture Storvex lấy từ ZIP thực tế, chỉ lưu đường dẫn, SHA, kích thước và thông tin nhận diện; MeYeuBe đích mô phỏng, không thực hiện Push thật. Regression kiểm tra không ghi tree/commit/ref khi có mismatch. Không có xác nhận deploy thực tế. npm registry EAI_AGAIN, chưa cài dependencies/build Next.js.

Trước production: deploy Preview, cập nhật PWA, thử ZIP đúng dự án, Storvex → MeYeuBe (chỉ Review/kiểm tra chặn), đổi repo giữ ZIP, cảnh báo nhạy cảm, Sync deletion consent, file lớn qua OIDC, progress mobile/PC, success sheet/modal đóng/mở, mất mạng và phục hồi. Dùng repo thử nghiệm cho thao tác ghi.
