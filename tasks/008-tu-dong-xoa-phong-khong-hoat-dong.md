# 008 — Tự động xoá phòng sau 5 tiếng không hoạt động

**Trạng thái:** Đóng — thay bằng [tasks/009-chon-ma-phong-1-so-xoa-thu-cong.md](009-chon-ma-phong-1-so-xoa-thu-cong.md).

**Lý do đóng:** TTL deletes của Firestore không nằm trong hạn mức miễn phí — phải bật gói
Blaze (trả theo dùng) mới xoá được, đi ngược mục tiêu "không tốn tiền". Với quy mô chơi riêng
nhóm bạn (vài phòng nhỏ, không bao giờ chạm giới hạn 1 GiB miễn phí), chủ dự án chọn thay bằng
cơ chế xoá phòng **thủ công, có xác nhận PIN**, gộp chung với việc đổi mã phòng xuống 1 chữ số
— xem task 009. Phần code `ROOM_TTL_MS`/`expireAt`/`roomExpiry` đã thêm trong task này cần
được gỡ bỏ lại khi làm task 009.

## Yêu cầu gốc

Chủ dự án: "thêm 1 bộ cài đặt ngầm, nếu 1 phòng game không hoạt động trong 5 tiếng thì
auto xóa nhé. để bộ nhớ của google không chiếm dung lượng." Mục tiêu: phòng chơi
(`rooms/{roomId}` trên Firestore) không còn ai ghi sổ trong 5 tiếng thì tự mất, để dữ liệu
không tồn đọng vô thời hạn trên gói Firestore Spark miễn phí (giới hạn 1 GiB lưu trữ — xem
`SPEC_TONG_THE.md` mục 1).

## Hướng làm — dùng TTL có sẵn của Firestore (không cần server riêng)

Firestore có sẵn tính năng **Time-to-live (TTL)**: chỉ cần 1 trường kiểu Timestamp trong
document, khai báo 1 lần trên Firebase Console rằng trường đó là "hạn dùng", Google sẽ tự
xoá document khi quá hạn — miễn phí, không cần Cloud Functions (dự án đang cố giữ kiến trúc
zero-server, xem `SPEC_TONG_THE.md`). Lưu ý: Firestore **không đảm bảo xoá đúng giờ**, tài
liệu Google ghi nhận document thường được xoá **trong vòng 24 giờ sau khi hết hạn** — tức là
phòng sẽ mất "sau khoảng 5 đến tối đa ~29 tiếng không hoạt động", không phải chính xác giờ
thứ 5. Cần nói rõ điều này với chủ dự án, không hứa đúng 5h00p.

## 1. Việc trong code (`app.js`)

- Thêm hằng số thời gian chờ, ví dụ `const ROOM_TTL_MS = 5*60*60*1000;` (5 tiếng), đặt cạnh
  `MAX=10` cho dễ tìm.
- Thêm trường mới `expireAt` (kiểu `firebase.firestore.Timestamp`, **không phải** số mili-giây
  như trường `at` hiện có) vào document phòng:
  - Trong `createRoom()`: khi `tx.set(target, {...})` lúc tạo phòng, thêm
    `expireAt: firebase.firestore.Timestamp.fromMillis(Date.now()+ROOM_TTL_MS)`.
  - Trong `flush()`: mỗi lần `target.set({dev, at: Date.now(), s: j}, {merge:true})` ghi sổ
    thành công (tức còn hoạt động), **làm mới** `expireAt` thêm vào object đó cùng công thức
    trên — coi đây là "chạm vào phòng thì gia hạn thêm 5 tiếng kể từ bây giờ".
  - Trong `claimDlg()`: khi chuyển quyền Ngân hàng (`batch.update(ref, {hostUid:uid})`), cũng
    gia hạn `expireAt` trong cùng batch, vì đây cũng là một hoạt động của phòng.
  - Không cần đọc/hiển thị `expireAt` ở UI — đây là "cài đặt ngầm" theo đúng yêu cầu, không
    cần người chơi thấy đếm ngược hay cảnh báo gì.
- Không đổi hành vi khi phòng đã bị xoá: luồng hiện tại trong `got(sn)` đã xử lý đúng trường
  hợp `!sn.exists` (báo "Không tìm thấy phòng ... Kiểm tra lại link mời.") — tức là khi
  Firestore tự xoá phòng do TTL, người dùng mở lại link cũ sẽ thấy đúng thông báo đó, không
  cần thêm code mới cho phần này.

## 2. Việc trong `firestore.rules`

Rule `update` hiện tại chỉ cho phép đổi đúng các khoá:
```
request.resource.data.diff(resource.data).affectedKeys().hasOnly(['dev', 'at', 's'])
```
và nhánh nhận quyền Ngân hàng chỉ cho đổi `['hostUid']`. Cần thêm `expireAt` vào cả hai danh
sách khoá được phép, và vào danh sách khoá hợp lệ ở `allow create` (`hasOnly([..., 'expireAt'])`).
Nên validate thêm kiểu dữ liệu, ví dụ `request.resource.data.expireAt is timestamp`, để tránh
ghi sai kiểu làm hỏng chính sách TTL.

## 3. Việc chủ dự án cần làm 1 lần trên Firebase Console (không code được)

Sau khi Dev deploy xong phần code + rules ở trên, chủ dự án cần tự làm (ghi rõ trong
`HUONG_DAN_KY_THUAT.md` mục "Thiết lập Firebase" sau khi Dev xong):

1. Vào [Firebase Console](https://console.firebase.google.com/) → dự án đang dùng →
   **Firestore Database** → tab **TTL** (hoặc "Time-to-live chính sách").
2. Thêm chính sách mới: Collection ID `rooms`, trường thời gian `expireAt`.
3. Firebase cần vài phút đến vài giờ để chính sách có hiệu lực lần đầu; sau đó phòng nào quá
   hạn sẽ tự biến mất trong vòng tối đa khoảng 24 giờ kể từ lúc hết hạn.

Đây là bước **bắt buộc phải làm thủ công 1 lần**, không có API phía client (web SDK) để bật
TTL — nếu bỏ qua bước này, trường `expireAt` vẫn được ghi nhưng sẽ không có tác dụng xoá gì cả.

## 4. Phạm vi KHÔNG làm trong task này

- Không xoá 2 subcollection con của phòng (`rooms/{roomId}/private/pin` và
  `rooms/{roomId}/claims/{hash}`) — TTL trên document `rooms/{roomId}` chỉ xoá đúng document
  đó, **không tự xoá các subcollection bên trong** (đây là giới hạn đã biết của Firestore).
  Hai subcollection này rất nhỏ (1 hash PIN, vài lượt nhận quyền), không đáng kể so với giới
  hạn 1 GiB, nên chấp nhận để lại — không cần thêm cơ chế dọn riêng cho chúng trong task này.
  Nếu sau này chủ dự án thấy cần dọn luôn, mở task riêng.
- Không thêm Cloud Functions hay bất kỳ dịch vụ trả phí nào — giữ đúng kiến trúc zero-server.
- Không đổi `MAX=10`, mã phòng 3 số, PIN 1 số, hay bất kỳ hành vi nghiệp vụ nào khác.

## 5. Kiểm thử cần có trước khi báo xong

- Dùng Firestore Emulator: tạo phòng, xác nhận document có `expireAt` đúng = thời điểm tạo + 5
  tiếng. Ghi sổ (flush) rồi kiểm tra `expireAt` được cập nhật thành thời điểm ghi sổ + 5 tiếng
  (tức được gia hạn, không giữ nguyên mốc cũ).
- Thử claim quyền Ngân hàng bằng PIN, xác nhận `expireAt` cũng được gia hạn trong cùng batch.
- Xác nhận `firestore.rules` mới không chặn các luồng cũ (tạo phòng, ghi sổ liên tục, claim
  PIN) — chạy lại đúng các kịch bản kiểm thử đã có ở task 001–003.
- Không thể kiểm thử việc Firestore thật sự xoá sau 5 tiếng trong phạm vi 1 phiên làm việc —
  ghi rõ trong Dev log rằng phần này chỉ xác minh được cấu hình đúng, không chờ được thời gian
  thật để thấy document biến mất.

## Dev log (Codex)

- Đính chính mục tiêu chi phí theo [tài liệu Google](https://firebase.google.com/docs/firestore/pricing#free-quota). TTL deletes yêu cầu bật thanh toán. Dự án vẫn dùng cấu hình hiện tại. Chưa bật TTL, triển khai Rules hay phát hành bản web lên môi trường thật.
- `app.js` ghi Timestamp `expireAt` khi tạo phòng, mỗi lần gửi sổ và khi nhận quyền trong batch. Rules kiểm tra kiểu Timestamp và giới hạn các trường thay đổi. Hướng dẫn thiết lập trong `HUONG_DAN_KY_THUAT.md`.
- Chrome với 3 phiên độc lập, Firebase Auth và Firestore Emulator đạt. Tạo phòng 4 người có hạn bằng thời điểm tạo cộng 18.000.000 ms. Ba lần cộng 50$ đều đồng bộ và gia hạn theo thời điểm ghi. Mở lại link giữ đúng ghế. PIN sai giữ nguyên hạn và chủ phòng. PIN đúng đổi chủ và gia hạn 5 giờ trong cùng batch, máy cũ chuyển chỉ xem. Rules từ chối chuỗi, số và null ở trường hạn. Sổ khớp trên cả 3 máy.
- Chưa quan sát xoá thật. TTL thường xử lý trong vòng 24 giờ sau hạn, không có cam kết tối đa 29 giờ. Việc giữ tài liệu PIN theo mục 4 khiến mã phòng đã xoá không thể tái sử dụng với Rules hiện tại.

## QC (BA/QC — Claude Code)

_(điền sau khi Dev báo xong)_
