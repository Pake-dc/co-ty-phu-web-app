# 001 — Cấu hình Firebase & Tạo phòng + QR Code

**Trạng thái:** Xong

## Yêu cầu gốc

Theo `SPEC_TONG_THE.md` (SA/PM): chuyển app từ đồng bộ `window.claude` sang hệ thống phòng chơi online miễn phí qua Firebase (Firestore + Anonymous Auth), Ngân hàng tạo phòng rồi gửi Link/QR cho người chơi, tối đa 10 người.

## Spec (BA/QC — Claude Code)

Đây là task đầu tiên trong 3 task (001 → 002 → 003) tách từ `SPEC_TONG_THE.md`. Task này **chỉ** làm phần cấu hình + tạo phòng, **chưa** đụng vào phần đồng bộ realtime (`connect/send/flush/got` — để dành cho task 002).

### 1. `index.html`
- Thêm vào `<head>`, trước `<script src="data.js">`:
  - Firebase SDK bản compat mới nhất từ `gstatic.com`: `firebase-app-compat.js`, `firebase-auth-compat.js`, `firebase-firestore-compat.js`.
  - File cấu hình: `<script src="firebase-config.js"></script>` — **file này đã có sẵn trong repo, đã điền `window.FIREBASE_CONFIG` thật, không được sửa giá trị trong đó.**
  - Thư viện tạo QR code phía client, ví dụ `qrcode-generator` qua CDN (jsdelivr hoặc cdnjs), bản rút gọn (~10 KB).
- Không cần thêm `firebase-analytics` — dự án không dùng Analytics.

### 2. `app.js` — hằng số
- Dòng 16: đổi `const MAX=12;` → `const MAX=10;`.

### 3. `app.js` — tạo phòng (Ngân hàng)
Thêm logic tạo phòng khi Ngân hàng bấm "Tạo bàn mới" (`newDlg()`, dòng ~175) hoặc một nút riêng trong tab **Bàn** (`vBan()`, dòng ~170):

- Khi tạo bàn mới xong (sau khi `newBook(...)` chạy trong `A.new`/`newDlg`'s submit handler), nếu có mạng, tự tạo phòng:
  1. Đảm bảo đã đăng nhập ẩn danh: `await firebase.auth().signInAnonymously()`. Lấy `auth.currentUser.uid`.
  2. Sinh `roomId` ngẫu nhiên 6 ký tự, bảng chữ cái **loại bỏ `0,O,1,I`** (ví dụ dùng `"23456789ABCDEFGHJKLMNPQRSTUVWXYZ"`).
  3. Kiểm tra phòng chưa tồn tại: `db.collection('rooms').doc(roomId).get()` — nếu đã tồn tại thì sinh lại mã khác (thử tối đa ~5 lần).
  4. Sinh PIN 4 số ngẫu nhiên (`Math.floor(1000+Math.random()*9000)`), tính `pinHash = sha256(pin)` (dùng Web Crypto API `crypto.subtle.digest('SHA-256', ...)`, không cần thư viện ngoài, viết hàm `async function sha256(s){...}` trả về hex string).
  5. Ghi document:
     ```js
     db.collection('rooms').doc(roomId).set({
       roomId, hostUid: uid, pinHash, dev, at: Date.now(), createdAt: Date.now(), s: JSON.stringify(S)
     })
     ```
     (`dev` là biến mã máy đã có sẵn trong `app.js` dòng 208).
  6. Cập nhật URL: `history.replaceState(null,'','?room='+roomId)`.
  7. Lưu `roomId` hiện tại vào 1 biến module-scope mới, ví dụ `let roomId=null` (đặt cạnh biến `ref` dòng 207).
  8. Hiện hộp thoại (dùng hàm `show(...)` có sẵn) với: **Link mời** (`location.origin+location.pathname+'?room='+roomId`), **Mã QR** (render bằng thư viện đã nhúng, vẽ vào 1 `<div>`/`<canvas>` trong hộp thoại), **Mã phòng** (hiển thị to, dễ đọc), **Mã PIN** (hiển thị, kèm dòng chú thích "Ghi nhớ mã này để lấy lại quyền Ngân hàng nếu đổi máy").

### 4. `app.js` — UI tab Bàn (`vBan`)
- Nếu phòng đã được tạo (`roomId` khác `null`) và đang là Ngân hàng (`mode==='bank'`), thêm nút **"Hiện mã QR & Link mời"** mở lại đúng hộp thoại ở bước 3.8 (không tạo phòng mới, chỉ hiện lại).
- Nếu chưa có phòng và đang Ngân hàng, thêm nút **"Tạo phòng online (chia sẻ QR)"** chạy lại luồng ở mục 3.

### Không làm trong task này
- Không sửa `connect()`, `send()`, `flush()`, `got()` — để task 002 làm.
- Không làm phần "chọn ghế người chơi" hay "giữ Ngân hàng bằng PIN" — để task 002/003.

## Tiêu chí hoàn thành

- Mở app, tạo bàn mới → tự tạo phòng trên Firestore (coi trên Firebase Console mục Firestore → Data → `rooms` → thấy document mới với đủ `roomId, hostUid, pinHash, dev, at, createdAt, s`).
- Hộp thoại hiện đúng Link + QR (QR quét bằng điện thoại ra đúng link) + Mã phòng + Mã PIN.
- URL trình duyệt đổi thành `?room=XXXXXX` sau khi tạo phòng.
- `MAX` đã là 10 (thử thêm người chơi thứ 11 phải bị chặn như trước, chỉ đổi giới hạn số).
- Không có lỗi Console. `ok()` vẫn trả `true`.
- Không phá vỡ luồng chơi offline (không bấm tạo phòng online thì app vẫn chạy với `localStorage` như cũ).

## Dev log (Dev — Codex)

- Đã thêm Firebase compat 13.5.1, cấu hình sẵn có và qrcode-generator vào `index.html`; giữ nguyên `firebase-config.js`.
- `app.js`: giới hạn 10 người chơi, hỗ trợ tự tạo phòng sau khi tạo bàn mới, tạo phòng từ tab Bàn, link mời, sao chép link, QR và PIN 4 số. Transaction kiểm tra trùng mã và tạo phòng nguyên tử.
- Điều chỉnh bảo mật cùng task 003: `pinHash` lưu tại `rooms/{roomId}/private/pin`, document phòng giữ các trường công khai còn lại. Người chơi không thể đọc hash trực tiếp.
- Đã chạy Chrome với Firebase Auth/Firestore Emulator: tạo bàn 4 người, đổi URL đúng mã phòng, giải mã ảnh QR ra chính xác link, PIN hiển thị đúng 4 số. Tạo bàn offline 10 người, nút thêm người thứ 11 bị chặn, tải lại trang giữ dữ liệu và `ok()` trả `true`.
- Đã xác nhận Firebase thật đăng nhập Anonymous và đọc phòng được; transaction tạo phòng/PIN theo schema mới bị `permission-denied`. Chờ Publish `firestore.rules` mới lên Firebase Console để QC dự án thật.

## QC (BA/QC — Claude Code)

**Đạt.** Đã đọc toàn bộ diff `index.html`/`app.js` và kiểm thử tự động bằng Chrome headless (Puppeteer) chạy thẳng trên **Firebase thật** và **GitHub Pages thật** (https://pake-dc.github.io/co-ty-phu-web-app/), dùng 2 "hồ sơ trình duyệt" tách biệt hoàn toàn để mô phỏng đúng 2 máy/2 tài khoản ẩn danh khác nhau:

- Bấm "Tạo bàn mới" qua UI thật → phòng được tạo trên Firestore (transaction tạo `rooms/{roomId}` + `private/pin` nguyên tử), nhận đúng Link mời, Mã QR (giải mã được), Mã phòng, PIN 4 số.
- `MAX=10` đã áp dụng đúng.
- Đánh giá thêm: Codex tự nâng cấp bảo mật tốt hơn spec gốc — tách `pinHash` sang subcollection `private/pin` thay vì để ngay trên document phòng (ai biết `roomId` cũng đọc được), tránh lộ hash cho người chơi. Đã soi kỹ logic Rules liên quan (`get`/`getAfter` ràng buộc chéo), hợp lý và chặt chẽ.
- 0 lỗi Console/JavaScript trong suốt kiểm thử.
