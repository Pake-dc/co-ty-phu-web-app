# 002 — Đồng bộ Realtime & Chọn người chơi khi vào phòng

**Trạng thái:** Xong

## Yêu cầu gốc

Theo `SPEC_TONG_THE.md` (SA/PM), mục 3.1 và 3.3.2, 4.2: thay cơ chế đồng bộ `window.claude` bằng Firestore realtime, và khi người chơi mở link phòng phải chọn đúng ghế của mình, nhớ lại khi thoát-vào lại.

## Spec (BA/QC — Claude Code)

Làm sau khi task 001 đã xong (đã có Firebase SDK nhúng, đã có `roomId`, đã tạo được phòng).

### 1. Đọc `?room=` khi mở app
Trong `boot()` (dòng ~293) hoặc đầu `connect()`, trước khi làm gì khác:
- `const qRoom = new URLSearchParams(location.search).get('room')`.
- Nếu có `qRoom`: đây là máy **vào phòng có sẵn** (Ngân hàng mở link của chính mình, hoặc người chơi quét QR) → gán `roomId = qRoom`, bỏ qua bước tạo phòng mới, nhảy thẳng vào luồng kết nối Firestore bên dưới.
- Nếu không có `qRoom`: giữ nguyên hành vi cũ (local/demo), `connect()` không làm gì cho tới khi Ngân hàng chủ động tạo phòng (task 001).

### 2. Viết lại `connect()` (dòng 221–226), `send()`/`flush()` (210–213), `got()` (214–220)
- Bỏ hoàn toàn nhánh `window.claude`.
- `connect()` mới:
  ```js
  async function connect(){
    if(!roomId)return; // chưa có phòng thì không kết nối
    await firebase.auth().signInAnonymously().catch(()=>{});
    const uid = firebase.auth().currentUser?.uid;
    ref = firebase.firestore().collection('rooms').doc(roomId);
    ref.onSnapshot(sn=>got(sn,uid), ()=>{netErr='Mất kết nối với bàn chung. Tải lại trang để thử lại.';ready=false;draw()});
  }
  ```
- `flush()`: đổi `ref.set({dev,at:Date.now(),s:j})` → `ref.set({dev,at:Date.now(),s:j},{merge:true})` (giữ nguyên try/catch hiện có) — **bắt buộc `merge:true`** để không ghi đè mất `hostUid`/`pinHash` của phòng.
- `got(sn, uid)`: giữ nguyên toàn bộ logic so sánh `dev` và cập nhật `S` hiện tại (dòng 215–219), nhưng:
  - Sau khi có dữ liệu phòng `d`, so sánh `uid === d.hostUid` để quyết định `mode`:
    - Khớp → `mode='bank'`, `canW=true`.
    - Không khớp → `mode='watch'`, `canW=false` (trừ khi sau này nhận PIN ở task 003).
  - Việc này thay cho đoạn `canW=user?await user.can(...)` cũ (bỏ hẳn, vì không còn `window.claude`).

### 3. Chọn ghế khi vào phòng lần đầu (người chơi, không phải Ngân hàng)
- Khi `mode` xác định là `'watch'` lần đầu tiên trong phòng này (không khớp `hostUid`):
  - Đọc `localStorage.getItem('tau-xuyen-a-room-'+roomId+'-me')`.
  - Nếu **chưa có** giá trị lưu: hiện hộp thoại "Bạn là ai trong bàn?" liệt kê `S.players` đang hoạt động (`act()`), mỗi dòng là 1 nút chọn (dùng lại style nút như `vCa()`), thêm 1 lựa chọn **"Chỉ xem chung"**.
    - Chọn 1 người chơi → lưu `localStorage.setItem('tau-xuyen-a-room-'+roomId+'-me', String(i))`, set biến `me=i`, `role='player'`, `tab='toi'`.
    - Chọn "Chỉ xem chung" → lưu giá trị đặc biệt (ví dụ chuỗi `'watch'`) vào cùng khóa, không set `me`, giữ `role='bank'` nhưng chỉ xem (không có nút ghi sổ vì `canW=false` đã chặn).
  - Nếu **đã có** giá trị lưu từ trước: tự động set `me`/`role`/`tab` tương ứng mà không hỏi lại (áp dụng mỗi lần `got()` xác lập `mode='watch'` lần đầu sau khi `ready` chuyển `true`).
- Lưu ý: khóa `localStorage` phải theo từng `roomId` riêng (không dùng chung khóa `KEY` cũ), để nhiều phòng trên cùng máy không đụng nhau.

### 4. Giữ tương thích
- Không đổi cấu trúc `S` (`v:2`, `players`, `own`, `bank`, `cards`, `led`) — chỉ chuyển đường ống vận chuyển.
- `write()`, `ok()`, `revoke()` không đổi gì.
- Luồng không có `?room=` (chơi offline/demo) phải chạy y như trước khi có task này.

## Tiêu chí hoàn thành

- Mở link `?room=XXXXXX` trên 1 trình duyệt khác (hoặc tab ẩn danh) → tự đăng nhập ẩn danh, nhận đúng dữ liệu `S` hiện tại của phòng, hiện hộp thoại chọn ghế, chọn xong vào đúng tab "Của tôi" của người đó.
- Đóng tab, mở lại đúng link → vào thẳng đúng ghế đã chọn, không hỏi lại.
- Ngân hàng (máy tạo phòng) mở lại đúng link của mình → tự nhận `mode='bank'`, ghi sổ vẫn cập nhật real-time sang các máy khác trong vài giây.
- Người chơi xem thấy sổ cập nhật ngay khi Ngân hàng ghi (không cần F5).
- `ok()` trả `true` ở cả máy Ngân hàng lẫn máy người chơi sau khi đồng bộ.
- Không còn tham chiếu nào tới `window.claude` trong `app.js`.

## Dev log (Dev — Codex)

- `app.js`: bỏ toàn bộ tham chiếu `window.claude`, kết nối Firestore theo `?room=`, xác định quyền bằng `hostUid`, ghi sổ với `{merge:true}`, lưu dữ liệu và ghế riêng theo mã phòng. Giữ cấu trúc sổ v2 và logic `write()`, `ok()`, `revoke()`.
- Chrome với hai profile độc lập và Firebase Emulator: máy A ghi 3 dòng, máy B nhận đúng sổ và chọn ghế 1; máy A ghi thêm, máy B nhận ngay mà không tải lại; đóng/mở tab B giữ đúng ghế, tải lại tab A vẫn có quyền ghi. `ok()` đều trả `true`.
- Kiểm tra thêm: Ngân hàng tải lại tab ngay sau khi ghi dòng mới vẫn khôi phục và gửi sổ; tạo phòng thứ hai không đổi sổ phòng đầu và ghế của B được nhớ riêng.
- Chờ QC trên Firebase thật sau khi Publish Rules mới.

## QC (BA/QC — Claude Code)

**Đạt.** Kiểm thử tự động trên Firebase thật + GitHub Pages thật, 2 hồ sơ trình duyệt tách biệt (2 "máy" thật sự độc lập, 2 phiên đăng nhập ẩn danh khác nhau):

- Máy Ngân hàng thêm 1 người chơi mới (qua `write()` thật) → máy người chơi khác (đã mở sẵn link phòng) nhận được ngay lập tức, không cần F5.
- Máy người chơi mở link `?room=...` lần đầu → đúng hộp thoại "Bạn là ai trong bàn?", chọn ghế xong vào đúng "Của tôi" với đúng tên.
- Tải lại (F5) trang người chơi → tự vào thẳng đúng ghế đã chọn, không hỏi lại, không có `[data-a="seat"]` xuất hiện lại.
- Không còn tham chiếu `window.claude`, xác nhận qua code review.
- 0 lỗi Console ở cả 2 phía trong toàn bộ kịch bản.

Lưu ý khi tự kiểm thử: phải dùng 2 "browser context" (hồ sơ) tách biệt để mô phỏng 2 máy — nếu mở 2 tab cùng 1 trình duyệt/hồ sơ, Firebase Anonymous Auth sẽ dùng chung phiên đăng nhập và làm sai lệch kết quả test (không phải lỗi của app, chỉ là đặc điểm cần lưu ý khi QC).
