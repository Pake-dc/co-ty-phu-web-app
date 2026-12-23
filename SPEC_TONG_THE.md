# Spec Tổng Thể — Nâng Cấp Đồng Bộ Phòng Chơi & QR Code

> **Vai trò:** SA/PM (Google Gemini)  
> **Mục tiêu:** Chuyển từ đồng bộ đơn bàn qua `window.claude` sang hệ thống phòng chơi trực tuyến **miễn phí, không cần máy chủ cá nhân**, tối đa **10 người chơi**, Ngân hàng tạo phòng gửi **Link / Mã QR** để mọi người cùng xem dữ liệu ván chơi theo thời gian thực và khôi phục đúng phiên khi thoát ra vào lại.

---

## 1. Kiến trúc công nghệ (100% Miễn phí, Zero-Server)

| Thành phần | Công nghệ | Chi phí & Giới hạn |
| --- | --- | --- |
| **Frontend** | HTML / CSS / JS thuần (giữ nguyên kiến trúc hiện tại, không build step) | Miễn phí |
| **Hosting** | **GitHub Pages** (nhánh `main`, thư mục `/`) | Miễn phí, có sẵn HTTPS cho mobile quét QR |
| **Database Realtime** | **Firebase Cloud Firestore** (gói Spark - Free) | Miễn phí, **không tự tạm dừng (pause)** khi lâu không dùng. Giới hạn: 1 GiB lưu trữ, 50K reads/ngày, 20K writes/ngày |
| **Xác thực** | **Firebase Anonymous Auth** | Miễn phí, người chơi vào phòng không cần đăng ký tài khoản |
| **Tạo mã QR** | Thư viện JS phía client qua CDN (`qrcode-generator` hoặc tương đương, ~10 KB) | Miễn phí, tự sinh QR từ URL phòng ngay trên trình duyệt |

---

## 2. Giới hạn & Quy ước dữ liệu

### 2.1. Giới hạn người chơi
- Trong `app.js`, cập nhật hằng số `MAX = 10` (thay cho `12`).

### 2.2. Cấu trúc Document trên Firestore (`rooms/{roomId}`)
Mỗi phòng chơi là 1 document tại đường dẫn `rooms/{roomId}` (`roomId` gồm 6 ký tự chữ hoa + số dễ đọc, loại bỏ ký tự dễ nhầm như `0/O`, `1/I`, ví dụ: `A7K9P2`):

```json
{
  "roomId": "A7K9P2",
  "hostUid": "<firebase_anonymous_uid_cua_ngan_hang>",
  "pinHash": "<sha256_cua_ma_pin_4_so>",
  "dev": "<ma_may_ngan_hang>",
  "at": 1766425000000,
  "createdAt": 1766425000000,
  "s": "<JSON.stringify(S)>"
}
```

- **Lưu ý tương thích:** Giữ nguyên cấu trúc object `S` (`S.v === 2`, `S.players`, `S.own`, `S.bank`, `S.cards`, `S.led`) và quy tắc `write()` / `ok()` trong `app.js`.
- **Tùy chọn vị trí quân cờ (nếu chủ dự án bật):** Có thể thêm trường `pos` (số ô `1..54`, mặc định `1`) vào từng phần tử `S.players[i]` nếu muốn app lưu thêm vị trí đứng trên bàn giấy.

---

## 3. Luồng nghiệp vụ chi tiết

### 3.1. Vào app & Định tuyến theo URL (`?room=`)
- **Trường hợp 1: Mở app không có `?room=` (Ngân hàng / Chơi offline)**
  - Chạy bình thường với `localStorage` (`tau-xuyen-a-2`) hoặc bàn mẫu (`demo`).
  - Khi bấm **"Tạo bàn mới"** → có tùy chọn **"Tạo phòng online (chia sẻ QR)"** (hoặc mặc định tạo phòng online nếu có mạng).
- **Trường hợp 2: Mở app qua Link / QR có `?room=A7K9P2`**
  - App tự động đăng nhập ẩn danh (`signInAnonymously()`), lắng nghe realtime document `rooms/A7K9P2` qua `onSnapshot`.
  - Cập nhật URL giữ nguyên `?room=A7K9P2`.

### 3.2. Tạo phòng (Ngân hàng)
1. Đảm bảo đã có `auth.uid` (qua `signInAnonymously()`).
2. Sinh `roomId` ngẫu nhiên (6 ký tự), kiểm tra chưa tồn tại trên Firestore.
3. Sinh **mã PIN 4 số** ngẫu nhiên (hoặc cho Ngân hàng tự nhập) để dự phòng khi đổi máy/mất cache; lưu dạng hash (`pinHash`) lên Firestore, hiển thị mã PIN cho Ngân hàng ghi nhớ trong tab **Bàn**.
4. Ghi document `rooms/{roomId}` lên Firestore với `hostUid = auth.uid`.
5. Cập nhật URL trình duyệt thành `?room={roomId}` (`history.replaceState`) và mở hộp thoại hiển thị **Link mời + Mã QR + Mã phòng**.

### 3.3. Người chơi tham gia & Khôi phục khi thoát ra vào lại
1. **Nhận diện dữ liệu ván chơi:** Khi mở lại đúng link `?room=A7K9P2`, `onSnapshot` tải toàn bộ `S` mới nhất từ Firestore (tiền, đất, thẻ, sổ).
2. **Nhận diện đúng ghế người chơi (`me`):**
   - Lần đầu vào phòng (hoặc khi `localStorage` chưa lưu ghế cho `roomId` này), hiển thị hộp thoại chọn nhanh: **"Bạn là ai trong bàn?"** (liệt kê các người chơi đang hoạt động trong `S.players` + tùy chọn *"Chỉ xem chung"*).
   - Lưu lựa chọn vào `localStorage` theo khóa riêng của phòng: `tau-xuyen-a-room-{roomId}-me`.
   - Khi thoát ra vào lại (F5, tắt tab, khóa màn hình) trên cùng trình duyệt, app đọc lại khóa này và mở thẳng tab **"Của tôi"** đúng tên người chơi đó.
3. **Nhận diện lại Ngân hàng khi thoát ra vào lại:**
   - Khi kết nối phòng, app so sánh `auth.uid === data.hostUid`.
   - Nếu khớp → tự động bật `mode = 'bank'`, `canW = true` (được quyền ghi).
   - Nếu không khớp (chơi trên máy khác / xóa cookie trình duyệt) → mặc định vào `mode = 'watch'` (Người chơi). Ngân hàng bấm **"Giữ Ngân hàng"** và nhập **mã PIN 4 số**; nếu `sha256(pin) === data.pinHash`, app cập nhật `hostUid = auth.uid` mới lên Firestore (thông qua rule cho phép đổi `hostUid` khi biết `pinHash` hợp lệ — hoặc dùng một field `claimPin` kiểm tra trong Firestore Rules).

---

## 4. Thay đổi kỹ thuật cần làm trong mã nguồn

### 4.1. `index.html`
- Nhúng Firebase SDK (`firebase-app-compat.js`, `firebase-auth-compat.js`, `firebase-firestore-compat.js` bản ổn định mới nhất từ `gstatic.com`).
- Nhúng thư viện tạo QR code phía client (ví dụ `qrcode-generator` từ CDN `cdnjs` hoặc `jsdelivr`).
- Thêm file cấu hình `firebase-config.js` (hoặc đặt biến cấu hình rõ ràng để chủ dự án điền `firebaseConfig` của mình).

### 4.2. `app.js` (khu vực `đồng bộ` dòng 206–226)
- Bỏ phụ thuộc `window.claude`.
- Viết lại `connect()`:
  - Khởi tạo Firebase App + `firebase.auth().signInAnonymously()`.
  - Đọc `roomId` từ `new URLSearchParams(location.search).get('room')`.
  - Gán `ref = db.collection('rooms').doc(roomId)` và lắng nghe `ref.onSnapshot(got, onErr)`.
- Cập nhật `flush()`: sử dụng `ref.update({ dev, at: Date.now(), s: j })` (hoặc `set` với `merge: true` để không ghi đè `hostUid` và `pinHash`).
- Cập nhật `got(sn)`: đọc `sn.exists` và `sn.data()`, kiểm tra `auth.currentUser.uid === d.hostUid` để quyết định `mode = 'bank'` hay `mode = 'watch'`.
- Thêm UI trong tab **Bàn** (`vBan`) và hộp thoại **Tạo bàn mới** (`newDlg`):
  - Nút **"Hiện mã QR & Link mời"**.
  - Hiển thị Mã phòng & Mã PIN (chỉ Ngân hàng thấy).
  - Nút **"Giữ Ngân hàng (nhập PIN)"** cho chế độ xem.

### 4.3. `firestore.rules`
File [`firestore.rules`](firestore.rules) đã được tạo sẵn ở thư mục gốc dự án để bảo vệ dữ liệu:
- Ai cũng đọc được phòng nếu biết `roomId` (không cho phép liệt kê `list` tất cả phòng).
- Chỉ người đã xác thực (`request.auth != null`) mới được tạo phòng mới với `hostUid == request.auth.uid`.
- Chỉ `hostUid` hiện tại mới được cập nhật trạng thái ván chơi `s`.
- Máy khác muốn nhận quyền Ngân hàng (`claim`) phải gửi kèm `claimPinHash == resource.data.pinHash`.

---

## 5. Đề xuất chia Task cho BA/QC (`tasks/`)

BA/QC (Claude Code) có thể dựa trên Spec này để tách thành các task tuần tự cho Dev (Codex):

1. **Task 001 — Cấu hình Firebase & Tạo phòng + QR Code:**
   - Thêm `firebase-config.js` (mẫu), nhúng Firebase SDK + thư viện QR vào `index.html`, giới hạn `MAX = 10`, triển khai tạo phòng (`rooms/{roomId}`), sinh mã PIN, hiện modal Link + QR.
2. **Task 002 — Đồng bộ Realtime & Chọn người chơi khi vào phòng:**
   - Thay `window.claude` trong `connect()`, `flush()`, `got()` bằng Firestore `onSnapshot` / `update`.
   - Thêm popup chọn ghế người chơi lần đầu vào link `?room=...` và lưu `localStorage` theo `roomId` để thoát ra vào lại đúng chỗ.
3. **Task 003 — Khôi phục & Chuyển quyền Ngân hàng bằng PIN + Kiểm thử:**
   - Triển khai tính năng nhập PIN để nhận lại quyền Ngân hàng khi đổi máy/mất cache, kiểm thử `ok()` trên Console và test đa thiết bị (1 Ngân hàng + nhiều Người chơi).

---

## 6. Việc chủ dự án cần làm 1 lần trên Firebase Console

1. Vào [Firebase Console](https://console.firebase.google.com/) → **Create a project** (gói Spark miễn phí).
2. Vào **Authentication → Sign-in method** → Bật **Anonymous**.
3. Vào **Firestore Database → Create database** (chọn region gần Việt Nam như `asia-southeast1` Singapore).
4. Vào tab **Firestore Rules**, dán nội dung từ file [`firestore.rules`](firestore.rules) và bấm **Publish**.
5. Vào **Project Settings → General → Your apps → Web (`</>`)** → copy đoạn `firebaseConfig` dán vào file `firebase-config.js` trong dự án.
6. Bật **GitHub Pages** cho repo (Settings → Pages → nhánh `main`, thư mục `/`) để có link HTTPS dùng cho QR Code.
