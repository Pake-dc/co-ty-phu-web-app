# 005 — Giao diện Tàu Xuyên Á trên điện thoại và iPad

**Trạng thái:** Xong

## Yêu cầu

Làm mới giao diện, ưu tiên thao tác trên điện thoại và iPad, không thêm banner.

## Thay đổi

- Mở thẳng bàn đang lưu hoặc bàn mẫu. Chọn **Vào phòng** để nhập mã 3 số. Liên kết có mã phòng vẫn kết nối trực tiếp.
- Thẻ người chơi có màu và tranh theo ghế. Chạm phần tên để xem tài sản thật của ghế. Nút danh sách bên cạnh tiêu đề **Người chơi** chuyển qua lại giữa thẻ và danh sách gọn.
- Điện thoại có thanh điều hướng dưới cùng và bảng chuyển tiền thu gọn. iPad có hai cột, bảng chuyển tiền được giữ trong tầm nhìn khi cuộn.
- Bản đồ có danh sách tìm theo số ô, địa danh hoặc chủ đất, hỗ trợ gõ không dấu. Ba bộ thẻ có nút mở trực tiếp.
- Các tệp thay đổi ở thư mục gốc gồm `index.html`, `design.css`, `app.js` và `ui.js`. Giữ nguyên dữ liệu, ảnh, font, cấu hình Firebase và Firestore Rules.

## Kiểm thử của Dev

- Kiểm tra khổ trình duyệt 375 × 812, 430 × 932, 820 × 1180, 1024 × 768 và máy tính.
- Thử danh sách gọn, giao diện tối, cỡ chữ, chuyển vai, nhập mã phòng và máy tính. Kiểm tra tìm “ha noi” ra ô 02 và mở thẻ Hà Nội.
- Thử Ngân hàng chuyển 100$ mỗi người cho bốn người trên bàn mẫu. Sau khi hoàn tác, bốn số dư trở về như ban đầu và sổ báo khớp.
- Cộng nhanh 50$ cho An, số dư tăng từ 1.355$ lên 1.405$. Hoàn tác về 1.355$.
- Chưa thử đồng bộ phòng Firebase giữa hai thiết bị thật.

## Cập nhật dự án

Áp dụng cả bốn tệp giao diện cùng lúc trên nền phiên bản `002a1d0`. Có thể thử bàn mẫu bằng cách mở `index.html`. Chức năng trực tuyến cần HTTPS hoặc localhost và kết nối Firebase. Để giữ dữ liệu lưu trong trình duyệt, dùng lại địa chỉ GitHub Pages cũ. Tránh ghi đè các thay đổi khác nếu nhánh chính đã cập nhật.

## QC (BA/QC — Claude Code)

**Đạt.**

- So sánh commit nền `002a1d0` với bản Dev gửi: chỉ 4 file `index.html`, `design.css`, `app.js`, `ui.js` đổi; xác nhận `data.js`, ảnh (`art/`, `cards/`, `board.webp`), font, `firebase-config.js`, `firestore.rules` giữ nguyên bit-for-bit.
- Dựng server cục bộ, kiểm thử tự động bằng Chrome (Puppeteer) ở đúng 4 khổ hình task yêu cầu: 375×812, 430×932, 820×1180, 1024×768 — 0 lỗi Console/JavaScript, 0 request lỗi ở mọi khổ.
- Xác nhận: điện thoại dùng thanh điều hướng dưới cùng; iPad giữ 2 cột với bảng Chuyển tiền luôn trong tầm nhìn; danh sách gọn/thẻ chuyển qua lại đúng bằng nút cạnh "Người chơi"; Bản đồ có ô tìm kiếm "Số ô, địa danh hoặc chủ đất" cùng 3 nút Cơ hội/Khí vận/Định mệnh.
- Thử Ngân hàng chuyển 100$ mỗi người cho 4 người (bàn mẫu): cả 4 số dư tăng đúng 100$, không lệch số, khớp với test case Dev nêu.
- Xác nhận hộp thoại địa danh (thẻ bài, từ bản vá trước) không bị ảnh hưởng, vẫn hiển thị đúng ảnh/bảng giá/thao tác.
- Đã deploy lên GitHub Pages (link cố định không đổi): https://pake-dc.github.io/co-ty-phu-web-app/

Chưa kiểm được: đồng bộ phòng Firebase giữa 2 thiết bị thật, và hành vi thật trên Safari iOS/iPadOS (chia đôi cửa sổ, bàn phím ảo) — như Dev đã nêu, cần người dùng tự thử trên thiết bị thật.
