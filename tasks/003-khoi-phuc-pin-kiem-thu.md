# 003 — Khôi phục & Chuyển quyền Ngân hàng bằng PIN + Kiểm thử

**Trạng thái:** Mới (chờ task 002 xong trước)

## Yêu cầu gốc

Theo `SPEC_TONG_THE.md` (SA/PM), mục 3.3.3: khi Ngân hàng đổi máy hoặc mất cache, phải nhập đúng mã PIN 4 số để giành lại quyền ghi sổ.

## Spec (BA/QC — Claude Code)

### 1. UI "Giữ Ngân hàng (nhập PIN)"
- Nút đang có sẵn `claim` trong `app.js` (`A.claim`, dòng ~248) hiện chỉ dùng cho chế độ cũ (chuyển Ngân hàng trong `localStorage`, không qua mạng). Với phòng online (`roomId` khác null), sửa hành vi nút này (hoặc thêm nhánh điều kiện theo `roomId`):
  - Mở hộp thoại `ask(...)` yêu cầu nhập **mã PIN 4 số**.
  - Khi submit: tính `claimPinHash = sha256(pin nhập vào)` (dùng lại hàm `sha256` đã viết ở task 001).
  - Ghi lên Firestore: `ref.update({hostUid: uid, claimPinHash})` — dựa đúng theo `firestore.rules` đã có (rule `update` cho phép khi `request.resource.data.claimPinHash == resource.data.pinHash`).
  - Nếu Firestore từ chối (PIN sai) → `catch` lỗi, hiện thông báo lỗi trong hộp thoại (dùng `$('#de').textContent = '...'`), **không** đổi `mode` cục bộ.
  - Nếu thành công → `got()` sẽ tự nhận ra `uid===d.hostUid` ở lần `onSnapshot` kế tiếp và chuyển `mode='bank'` như task 002 đã làm, không cần set tay thêm ở đây (nhưng kiểm tra lại cho chắc, update UI/toast báo "Đã giữ Ngân hàng").

### 2. Hiện mã PIN cho Ngân hàng xem lại
- Trong tab Bàn (`vBan`), khi đang là Ngân hàng của phòng này, thêm cách xem lại PIN đã tạo (task 001 đã hiện lúc tạo phòng, nhưng cần hiện lại được nếu Ngân hàng đóng hộp thoại mất) — lưu PIN gốc (plaintext, không phải hash) tạm thời trong biến bộ nhớ (không persist) lúc tạo phòng, và cho phép bấm lại nút "Hiện mã QR & Link mời" (đã có ở task 001) để xem lại Link/QR/Mã phòng/PIN cùng lúc.
  - Lưu ý bảo mật ở mức chấp nhận được cho nhu cầu này: PIN không cần lưu lại nếu mất tab (chấp nhận rủi ro Ngân hàng phải tạo phòng mới nếu quên và mất cache cùng lúc — ghi chú rõ điều này trong tooltip/chú thích nhỏ dưới mã PIN lúc hiện ra ở task 001, ví dụ: "Lưu mã PIN này lại (chụp màn hình), sẽ không hiện lại được nếu bạn đóng tab và xoá bộ nhớ trình duyệt").

### 3. Kiểm thử đa thiết bị (việc của Dev trước khi báo xong, BA/QC sẽ làm lại độc lập)
Thực hiện thủ công, ghi kết quả vào mục Dev log bên dưới:
1. Máy A (Ngân hàng): tạo bàn mới 4 người → tạo phòng → ghi 2-3 dòng sổ bất kỳ.
2. Máy B (điện thoại hoặc trình duyệt khác): quét QR hoặc mở link → chọn ghế người chơi 1 → xác nhận thấy đúng sổ, đúng tiền.
3. Trên máy A, ghi thêm 1 dòng sổ → xác nhận máy B thấy cập nhật trong vài giây không cần F5.
4. Đóng hẳn tab máy B, mở lại đúng link → xác nhận vào thẳng đúng ghế người chơi 1, không hỏi lại.
5. Xoá `localStorage` của máy A (hoặc dùng máy C) → mở đúng link phòng → xác nhận mặc định vào `watch` (không tự có quyền ghi) → bấm "Giữ Ngân hàng", nhập đúng PIN → xác nhận chuyển thành Ngân hàng, ghi sổ được, máy A cũ tự chuyển sang chỉ xem.
6. Thử nhập sai PIN ở bước 5 → xác nhận bị từ chối, có thông báo lỗi rõ ràng, không chiếm được quyền Ngân hàng.
7. Gõ `ok()` trong Console ở tất cả các máy đang mở phòng → phải trả `true`.

## Tiêu chí hoàn thành

- Toàn bộ 7 bước kiểm thử ở mục 3 đều đạt kết quả như mô tả.
- Nhập sai PIN bị từ chối rõ ràng, không có cách nào chiếm quyền Ngân hàng nếu không biết đúng PIN (thử trực tiếp gọi `ref.update(...)` sai `claimPinHash` qua Console cũng phải bị Firestore Rules chặn — có thể kiểm tra nhanh bằng tab **Rules playground** trong Firebase Console).
- Không có lỗi Console ở bất cứ bước nào.
- `ok()` luôn trả `true`.

## Dev log (Dev — Codex)

(Codex ghi lại đã sửa gì, file nào, kết quả 7 bước kiểm thử, có vướng mắc gì không.)

## QC (BA/QC — Claude Code)

(Kết quả review + kiểm thử độc lập: Đạt / Chưa đạt, lý do nếu chưa đạt.)
