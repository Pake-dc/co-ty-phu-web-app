# 004 — Nâng cấp giao diện/layout (v3)

**Trạng thái:** Xong

## Yêu cầu gốc

Chủ dự án gửi file `Tau-Xuyen-A-v3-source.zip` chứa bản nâng cấp giao diện/layout hoàn chỉnh (đã code sẵn, không qua Dev trong phiên này), yêu cầu BA/QC kiểm tra rồi cập nhật vào dự án, xoá file zip sau khi xong.

## Nội dung bản nâng cấp

So với bản trước (sau task 001–003), gói này thay:

- `index.html`, `app.js` — viết lại, giữ nguyên toàn bộ phần phòng online/Firebase (room, QR, PIN) của task 001–003.
- Thêm `design.css` (theme sáng/tối, bố cục mới, responsive), `ui.js` (icon SVG, chuyển theme, cỡ chữ, hiệu ứng chuyển trang), `train.png` (ảnh nền hero), `1.ttf`–`5.ttf` + `OFL.txt` (font "Be" tự host).
- `data.js`, `firebase-config.js`, `board.webp` giữ nguyên (không đổi).
- Thay đổi quan trọng nhất về nghiệp vụ: thêm luồng **"Chuyển tiền"** theo nhóm (Ngân hàng/1 người/Cả bàn, có loại trừ từng người) thay cho việc luôn phải dùng máy tính thủ công; thêm hộp thoại **cộng/trừ tiền nhanh** riêng từng người (bấm nhanh 50/100/200/300 hoặc nhập số). Chế độ máy tính thủ công cũ (`st`, nhiều dòng) vẫn còn, tự bật khi sửa dòng sổ (`redo`) hoặc khi đang có khoản dở dang.

## QC (BA/QC — Claude Code)

**Đạt.**

- Đọc toàn bộ diff giữa `app.js` cũ và mới. Soi kỹ logic tính tiền mới (`plan()`, `transfer()`, `sendGroup()`, `stage()` viết lại) cho các trường hợp: 1-1, Ngân hàng↔Cả bàn, Cả bàn↔1 người, có loại trừ người — đối chiếu từng công thức, khớp đúng với `write()`/sổ, không lệch số.
- Xác nhận toàn bộ phần Firebase (tạo phòng, đồng bộ realtime, PIN) không bị ảnh hưởng, giữ nguyên.
- Dựng server cục bộ, kiểm thử tự động bằng Chrome (Puppeteer): bấm qua hết các tab, thử "Chuyển tiền" (Ngân hàng → Cả bàn 4 người, mỗi người 100$) — tiền mặt từng người tăng đúng 100$ không sai lệch; thử hộp thoại cộng nhanh +50$ cho 1 người — đúng số, người khác không đổi; thử chuyển theme sáng/tối — hoạt động. 0 lỗi Console/JavaScript trong toàn bộ quá trình.
- Đã deploy lên GitHub Pages (link cố định không đổi): https://pake-dc.github.io/co-ty-phu-web-app/

Góp ý nhỏ, không chặn: khi đổi vai trò (Ngân hàng ⇄ Người chơi) từ nút ở header trong lúc đang mở một hộp thoại trên điện thoại, thanh điều hướng nhân bản trong hộp thoại có thể hiện sai tab đang chọn trong khoảnh khắc đó (thuần hiển thị, không ảnh hưởng dữ liệu/tiền bạc). Không cần sửa ngay.
