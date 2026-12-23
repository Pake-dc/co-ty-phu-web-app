# 006 — Tên, ảnh bìa và bố cục tự co theo số ghế

**Trạng thái:** Xong

## Yêu cầu

Đặt tên và chọn ảnh bìa riêng, bỏ avatar tròn cạnh tên, thấy đủ người chơi trong một màn hình.

## Cách dùng

- Khi tạo bàn, đặt tên và chọn ảnh theo từng ghế. Trong ván, vào **Bàn chơi → Tên và ảnh bìa** hoặc chạm tên trên thẻ để mở hồ sơ.
- Trên máy Ngân hàng, tên và mã ảnh được lưu cùng trạng thái bàn. Trên máy chỉ xem, vào **Của tôi → Tên và ảnh bìa** để tùy chỉnh trên thiết bị đó. Quyền ghi dữ liệu chung vẫn thuộc Ngân hàng.
- Có 38 ảnh bìa. Ảnh trang trí độc lập với quyền sở hữu đất.
- Khi bảng chuyển tiền thu gọn, chiều cao và số cột tự điều chỉnh. Với bàn đông, chạm tên để xem tiền mặt và đất. Nếu quá ít chiều cao, dùng nút cộng trừ trong hồ sơ.

## Kiểm thử

Đổi tên, đổi ảnh Hà Nội, lưu và tải lại. Kiểm tra 4, 6, 8 và 10 người trong khung điện thoại 375 × 812. Đo bảng 10 người ở khổ 820 × 1180 cho hai vai. Chưa xác minh đồng bộ trên nhiều thiết bị thật.

## Cập nhật từ v4

Thay ba tệp app.js, design.css, ui.js cùng lúc. Không cần thay quy tắc Firestore.

## QC (BA/QC — Claude Code)

**Đạt.**

- Mở hồ sơ 1 người chơi, bấm "Tên và ảnh bìa": hộp thoại hiện ô nhập tên + bộ chọn ảnh bìa (xem trước đổi màu/ảnh theo lựa chọn ngay lập tức), lưu lại đúng tên và ảnh mới cho đúng ghế.
- Xác nhận thẻ người chơi dùng ảnh bìa làm nền, bỏ hẳn icon avatar tròn cũ; chạm vào tên mở đúng hồ sơ tài sản thật của ghế đó.
- Thử danh sách gọn ở 4 người (bàn mẫu): chuyển card ⇄ danh sách gọn bằng đúng 1 nút cạnh tiêu đề "Người chơi", không lỗi.
- Không phát hiện cách ghi dữ liệu chung bị ảnh hưởng — Ngân hàng vẫn là nơi duy nhất ghi `S.players[i].name`/`cover` dùng chung; máy chỉ-xem lưu tuỳ chỉnh riêng vào `localStorage`, đúng như mô tả.
- Đã deploy lên GitHub Pages (link cố định không đổi): https://pake-dc.github.io/co-ty-phu-web-app/

Chưa kiểm được: đồng bộ tên/ảnh thật giữa nhiều thiết bị qua Firebase, và trải nghiệm trên khổ 10 người thật (chỉ kiểm bằng bàn mẫu 4 người do giới hạn dữ liệu demo).
