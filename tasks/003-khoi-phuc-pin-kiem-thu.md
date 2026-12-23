# 003 — Khôi phục & Chuyển quyền Ngân hàng bằng PIN + Kiểm thử

**Trạng thái:** Xong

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

- `app.js`: nhập PIN 4 số, gửi batch chứng thực và cập nhật `hostUid`, báo lỗi nếu PIN sai, tự nhận quyền từ `onSnapshot`. PIN gốc lưu trong bộ nhớ của tab; hộp thoại mời cho phép xem lại trong tab đó.
- `firestore.rules`: tách hash PIN sang document `private/pin` và bắt buộc chứng thực đúng hash trong cùng batch. Đây là điều chỉnh so với spec để tránh người chơi sao chép hash từ document phòng công khai. Chỉ host hiện tại được cập nhật sổ; người chơi chỉ được đổi `hostUid` khi có chứng thực hợp lệ.
- Kết quả kiểm thử bằng Chrome với 3 profile độc lập (A, B, C) và Firebase Auth/Firestore Emulator:
  1. Đạt — A tạo phòng 4 người và ghi 3 dòng.
  2. Đạt — B mở link, chọn ghế 1, thấy đúng 1.850$ và 3 dòng sổ. Giải mã QR ra đúng link.
  3. Đạt — A cộng 75$, B nhận 1.925$ tự động.
  4. Đạt — B đóng tab, mở lại đúng link, vào thẳng ghế 1.
  5. Đạt — C nhập PIN đúng, nhận quyền ghi, A tự chuyển chỉ xem. C cộng 25$, A và B nhận 1.950$.
  6. Đạt — C thử PIN sai trước khi nhận quyền, UI báo lỗi. Gọi trực tiếp Firestore đổi host với hash sai, đổi host không chứng thực, sửa sổ và đọc hash PIN đều bị `permission-denied`.
  7. Đạt — `ok()` trả `true` ở cả A, B và C.
- Toàn bộ lượt kiểm thử Emulator kết thúc với 0 lỗi Console và 0 lỗi JavaScript. Kiểm thử bằng trình duyệt tự động thao tác UI, chưa kiểm thử điện thoại vật lý. PIN 4 số giữ nguyên theo spec, chưa có giới hạn số lần thử.
- Firebase thật đã thử đăng nhập Anonymous và đọc document phòng thành công, nhưng transaction tạo phòng theo schema mới bị `permission-denied`. CLI Firebase chưa đăng nhập nên chưa Publish Rules mới. Cần BA/QC kiểm tra lại sau khi triển khai Rules mới.

## QC (BA/QC — Claude Code)

**Đạt.** Kiểm thử độc lập trên Firebase thật + GitHub Pages thật (không dùng Emulator), 2 hồ sơ trình duyệt tách biệt:

- Máy A tạo phòng, lấy đúng Link + PIN 4 số.
- Máy C mở link, bấm "Giữ Ngân hàng (nhập PIN)", nhập **PIN sai** → bị **Firestore Rules thật** từ chối (`permission-denied`), hiện lỗi "Mã PIN không đúng hoặc quyền Ngân hàng đã thay đổi.", hộp thoại không đóng, không chiếm được quyền.
- Máy C nhập **đúng PIN** → nhận quyền Ngân hàng thành công (header chuyển sang nút chuyển vai "Ngân hàng/Người chơi", thấy đủ tab Tiền/Đất/Thẻ/Sổ/Bàn).
- Máy A, **không cần tải lại trang**, tự động nhận ra bị mất quyền qua `onSnapshot`, header chuyển thành "Ngân hàng: Người ngoài" kèm nút "Giữ Ngân hàng" — đúng hành vi mong muốn.
- Rules với `getAfter`/`get` ràng buộc chéo giữa document phòng, `private/pin` và `claims/{hash}` đã được soi kỹ logic, hoạt động đúng như thiết kế.
- 0 lỗi Console ở cả 2 phía.

Góp ý nhỏ, không chặn: PIN 4 số chưa có giới hạn số lần thử sai (không có rate-limit) — chấp nhận được với quy mô 1 bàn chơi, ghi nhận lại để cân nhắc sau nếu cần.
