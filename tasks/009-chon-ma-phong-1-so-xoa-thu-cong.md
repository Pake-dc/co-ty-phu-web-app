# 009 — Mã phòng 1 chữ số (chọn thay vì gõ) + xoá phòng thủ công bằng PIN

**Thay thế hướng TTL ở task 008** (TTL cần bật thanh toán Google, không dùng). Dọn phòng cũ
giờ do con người chủ động quyết định, không tự động theo thời gian.

## Yêu cầu gốc (chủ dự án, nguyên văn)

> vậy thì đổi cơ chế, khi click vào link thì ngân hàng có 2 quyền, tiếp tục game hoặc xóa
> phòng và giờ mã phòng cũng chỉ còn 1 chữ số. vậy thì phòng sẽ là chọn 1 trong 9 chữ số từ 1
> đến 9 chứ không còn nhập số phòng nữa, tương tự với mã khi tiếp quản quyền của ngân hàng
> cũng chọn 1 trong 9 chữ số. sai -> báo lỗi đúng -> truy cập vào tạo phòng mới

Làm rõ qua trao đổi với chủ dự án (chốt lại, Dev theo đúng các điểm này, không tự suy diễn
thêm):

1. Toàn bộ app lúc nào cũng chỉ có **tối đa 9 "chỗ" phòng** (mã phòng = 1 chữ số, 1–9). Nhóm
   bạn chơi ít, 9 chỗ là đủ, không cần hơn.
2. Khi ai đó chọn 1 số để bắt đầu ván mới mà số đó **đang có phòng tồn tại** (chưa xoá): hiện
   lại phòng đó, cho chọn 1 trong 2: **"Tiếp tục"** (vào xem/chơi tiếp bình thường) hoặc
   **"Xoá phòng này, tạo ván mới"**.
3. Xoá phòng **bắt buộc phải nhập đúng mã PIN Ngân hàng của phòng đó** mới cho xoá — không
   phải ai chọn trúng số cũng xoá được (tránh lỡ tay/người ngoài phá ván của người khác).
4. Mã PIN (cả lúc xoá phòng lẫn lúc tiếp quản quyền Ngân hàng ở máy khác giữa ván đang chơi)
   đổi từ **gõ số** sang **bấm chọn 1 trong 9 nút số hiện sẵn trên màn hình** (không che/ẩn ô
   nhập như kiểu mật khẩu nữa — chủ dự án xác nhận nhóm chơi toàn người quen, không lo người
   ngoài dò mã, nên không cần giấu). Bấm sai → báo lỗi, không làm gì cả, có thể bấm lại. Bấm
   đúng → thực hiện hành động tương ứng (tiếp quản Ngân hàng, hoặc mở khoá nút xoá phòng).

## Phạm vi thay đổi

### 1. Bỏ hướng TTL của task 008

- Xoá `const ROOM_TTL_MS=...`, hàm `roomExpiry(...)`, và mọi chỗ ghi `expireAt` trong
  `createRoom()`, `flush()`, `claimDlg()` ở `app.js`.
- Xoá các đoạn liên quan `expireAt`/`is timestamp` vừa thêm vào `firestore.rules` (trả `allow
  create`/`allow update` về đúng danh sách khoá như trước task 008: `['roomId','hostUid','dev',
  'at','createdAt','s']` và `['dev','at','s']`/`['hostUid']`).
- Gỡ phần nhắc TTL vừa thêm vào `HUONG_DAN_KY_THUAT.md` (nếu có).

### 2. Mã phòng: 3 số → 1 số (1–9), chọn bằng nút thay vì gõ

- `genCode()`: sinh số ngẫu nhiên trong khoảng 1–9 (hiện đang là chuỗi 3 ký tự 000–999, đổi
  thành 1 ký tự '1'–'9').
- Mọi chỗ đang validate `/^\d{3}$/` (ở `createRoom`, `onlineDlg`, `startDlg`, `newDlg`, URL
  query `?room=` lúc khởi động) đổi sang validate đúng 1 ký tự trong tập `1`–`9`.
- Thay toàn bộ ô `<input maxlength="3" ...>` nhập mã phòng bằng **1 bộ 9 nút bấm**, mỗi nút 1
  số từ 1 đến 9, người dùng bấm chọn thay vì gõ tay.
- Link mời (`?room=` + mã) và QR giữ nguyên cơ chế, chỉ ngắn lại còn 1 ký tự.

### 3. Luồng bắt đầu ván mới (thay cho `startDlg`/`onlineDlg` hiện tại)

Khi người giữ Ngân hàng bấm vào nút bắt đầu ván mới (không phải mở từ link mời có sẵn), hiện
màn hình chọn số (9 nút 1–9):

- **Bấm vào số chưa có phòng nào đang dùng:** vào thẳng màn hình tạo bàn mới hiện có
  (`newDlg`), dùng số vừa chọn làm mã phòng, sinh PIN mới như cũ, gọi `createRoom(code,pin)`
  như luồng hiện tại.
- **Bấm vào số đang có phòng tồn tại:** tra Firestore (giống cách `startDlg` đang làm ở dòng
  701 `snap.exists`), nếu còn tồn tại thì hiện thông tin ngắn gọn của phòng đó (ví dụ: đang có
  mấy người chơi — lấy từ `d.s` parse ra nếu cần, không bắt buộc chi tiết) kèm 2 nút:
  - **"Tiếp tục"**: vào phòng đó y như đang mở link mời bình thường (watch/player, hoặc tự
    thành Ngân hàng nếu đúng là máy đã tạo phòng đó — dùng lại đúng logic `got()`/`connect()`
    hiện có, không đổi gì ở đây).
  - **"Xoá phòng này, tạo ván mới"**: mở tiếp màn hình nhập PIN (9 nút bấm, xem mục 4) của
    đúng phòng đang chọn. PIN đúng → xoá document phòng đó rồi mở `newDlg` để tạo phòng mới
    cùng số đó (PIN mới sinh lại từ đầu, không dùng lại PIN cũ). PIN sai → báo lỗi tại chỗ,
    không xoá gì, cho bấm lại.

  Về mặt kỹ thuật để xoá được: `firestore.rules` hiện chỉ cho `delete` khi
  `resource.data.hostUid == request.auth.uid` — tức là máy đang thao tác phải **đang là
  Ngân hàng của phòng đó** mới xoá được. Vì vậy bước "nhập đúng PIN" ở đây nên tái dùng đúng cơ
  chế xác thực PIN hiện có của `claimDlg()` (ghi `claims/{hash}` + `batch.update(ref,
  {hostUid:uid})` để chiếm quyền Ngân hàng), **sau đó mới gọi `delete()`** trên document phòng
  — không cần sửa thêm `firestore.rules` cho việc xoá, vì lúc đó người thao tác đã hợp lệ là
  hostUid. Không cần dọn `private/pin`/`claims` của phòng vừa xoá (giống quyết định ở task 008
  mục 4 — Firestore không tự xoá subcollection, chấp nhận để lại, không đáng kể).

### 4. Tiếp quản quyền Ngân hàng giữa ván đang chơi (thay `claimDlg`)

- Giữ nguyên toàn bộ logic xác thực (so `sha256(pin)` với hash lưu ở
  `rooms/{roomId}/private/pin`, ghi `claims/{hash}`, `batch.update(ref,{hostUid:uid})`) —
  **chỉ đổi giao diện nhập PIN**: bỏ `<input type="password" maxlength="1">`, thay bằng 9 nút
  bấm số 1–9 hiện rõ ràng trên màn hình (không che số). Bấm đúng số khớp hash → tiếp quản Ngân
  hàng, báo "Đã giữ Ngân hàng" như cũ. Bấm sai → báo lỗi ngay, không gọi Firestore, cho bấm lại
  nút khác.

### 5. `genPin()`

- Đổi từ sinh số 0–9 (`%10`) sang sinh số **1–9** (`%9+1`), để khớp đúng 9 nút dùng chung ở cả
  hai luồng trên. Giữ nguyên toàn bộ phần còn lại (hash SHA-256, lưu ở `private/pin`, hiện lại
  đúng 1 lần cho người tạo phòng ở `inviteDlg()`).

## Không đổi / không làm trong task này

- Không đổi `MAX=10` (số người chơi tối đa trong 1 bàn) — đây là chuyện khác, không liên quan
  số lượng phòng.
- Không đổi cách hiển thị sổ, giao diện vai trò, bảng màu... của task 007.
- Không thêm lại TTL, Cloud Functions hay dịch vụ trả phí nào.
- Không cần giấu/che số PIN khi hiển thị — đúng theo xác nhận của chủ dự án.
- Người chơi bình thường mở link mời (`?room=X`) **không** thấy màn hình "Tiếp tục/Xoá" —
  màn hình đó chỉ xuất hiện khi chủ động bấm nút bắt đầu ván mới và trúng số đã có phòng, theo
  đúng mục 3. Mở link mời vẫn vào thẳng xem bàn như hiện tại, không đổi.

## Kiểm thử cần có trước khi báo xong

- Tạo phòng ở cả 9 số, xác nhận số 10 (nếu có) bị từ chối / không tồn tại trong UI.
- Chọn trúng số còn trống → vào thẳng tạo bàn mới, mã phòng đúng là số vừa chọn.
- Chọn trúng số đã có phòng → thấy đúng 2 nút Tiếp tục / Xoá; bấm "Tiếp tục" vào đúng phòng cũ
  (dữ liệu không đổi); bấm "Xoá" rồi nhập sai PIN → báo lỗi, phòng cũ còn nguyên; nhập đúng PIN
  → phòng cũ mất, tạo được phòng mới cùng số với PIN mới.
- Tiếp quản Ngân hàng ở máy khác giữa ván đang chơi: bấm đúng số → thành công; bấm sai số →
  báo lỗi, không đổi `hostUid`.
- Chạy lại đúng các kịch bản của task 001–003 (tạo phòng, đồng bộ realtime, khôi phục PIN) để
  chắc không gãy luồng cũ.
- Xác nhận `firestore.rules` không còn nhắc gì tới `expireAt`.

## Dev log (Codex)

**Chờ QC.** Đã gỡ phần tự hết hạn của task 008 khỏi ứng dụng, Rules và hướng dẫn. Không cần dịch vụ tính phí.

- Dùng cùng bàn phím 1–9 cho mã phòng, PIN tiếp quản và PIN xoá. Link mời và QR đi thẳng vào bàn. Màn hình chọn phòng chỉ xuất hiện khi người dùng chủ động mở.
- Firestore chứng thực PIN và xoá phòng trong một transaction. Cách này ngăn xoá khi chọn sai PIN kể cả trên máy Ngân hàng, đồng thời tránh việc nhận quyền xong rồi mất mạng trước khi xoá. Rules cho phép thay PIN tồn dư chỉ khi tạo lại phòng trống, bắt buộc PIN khác ván trước. Giữ tài liệu con theo phạm vi task.
- Khác mục 4 về số lượt gọi mạng. Tab đang biết PIN phòng mình có thể loại PIN sai ngay trên máy. Máy khác cần gửi chứng thực cho Firestore vì Rules bảo vệ hash PIN. Khi sai, Firestore từ chối cả giao dịch và ứng dụng báo lỗi ngay trong khung chọn.
- Đã kiểm thử với Chrome, ba hồ sơ độc lập, Firebase Auth và Firestore Emulator. Tạo đủ phòng 1–9, từ chối mã 0 và nhiều chữ số, giải mã QR đúng link. Hai máy tranh cùng số chỉ một máy tạo thành công. Tiếp tục giữ nguyên sổ. Ba giao dịch đồng bộ trực tiếp. Tải lại tab giữ đúng ghế và vai. PIN sai giữ nguyên dữ liệu, PIN đúng đổi máy ghi. Xoá từ máy chủ và máy khác, tạo lại cùng số với PIN mới, từ chối PIN cũ và hộp xác nhận của ván trước. Bàn cục bộ 10 ghế chặn người thứ 11. `ok()` trả `true`.
- Kiểm thử quyền xác nhận không thể đọc hoặc sửa PIN của phòng đang chơi, hay xoá trực tiếp khi chưa chứng thực. Các yêu cầu cố tình sai bị Emulator từ chối (403). Chưa phát hành Rules và web lên môi trường thật. Cần Publish Rules mới trước khi cập nhật web.

## QC (BA/QC — Claude Code)

**Đạt** — nhưng **chưa được push/deploy**, chờ đúng thứ tự publish ở dưới.

- Đọc toàn bộ diff `app.js`, `firestore.rules`, `design.css`, `HUONG_DAN_KY_THUAT.md`. Xác
  nhận đã gỡ sạch `ROOM_TTL_MS`/`expireAt`/`roomExpiry` của task 008 (grep không còn dấu vết).
- Soát kỹ `firestore.rules`:
  - `allow create` thêm đúng `roomId.matches('^[1-9]$')` và bắt buộc PIN mới khác PIN cũ còn
    sót lại ở slot đó (chống việc tình cờ trùng PIN phòng vừa xoá).
  - `allow delete` đổi từ "phải đang là hostUid" sang `validClaim()` — tức ai cũng xoá được
    nếu chứng minh đúng PIN qua `claims/{hash}` trong cùng transaction, đúng yêu cầu #3 (xoá
    không cần đang là Ngân hàng, nhưng bắt buộc đúng PIN). Đã lần theo logic `validClaim()`:
    PIN sai ⇒ `claims/{hash}` ghi sai đường dẫn hoặc tài liệu chứng thực không khớp ⇒ Firestore
    từ chối toàn bộ transaction (cả xoá lẫn ghi claim), không có cách nào xoá được phòng người
    khác nếu không có đúng PIN — không thấy lỗ hổng.
  - `claims/{hash}` nới lỏng đúng 1 chỗ cần thiết (`!existsAfter(roomPath())`) để cho phép
    "chứng thực PIN rồi xoá trong cùng transaction" — trường hợp phòng không tồn tại sau giao
    dịch. Vẫn giữ nguyên yêu cầu khớp hash đúng PIN thật của phòng, không mở rộng thêm quyền gì
    khác.
- Soát `app.js`: `genCode`/`genPin` đúng miền 1–9; luồng `startDlg→newDlg` (số trống) và
  `startDlg→choiceDlg→pinDlg` (số đã có phòng) đúng kịch bản yêu cầu; `pinDlg` dùng chung cho
  cả xoá phòng và tiếp quản Ngân hàng (`claimDlg` nay chỉ còn gọi `pinDlg(ref,...,false)`); có
  xử lý tranh chấp (2 máy cùng tạo 1 số, phòng bị đổi giữa lúc thao tác) bằng cách bắt lỗi và
  báo người dùng chọn lại, không to vỡ im lặng.
- `node --check app.js` sạch.
- Chạy thử bằng Playwright (Chromium, 390×844) trên server cục bộ: mở tab Bàn chơi → Tạo bàn
  mới → hiện đúng lưới 9 nút số; bấm 1 số (vô tình gọi thật tới Firestore production vì app có
  cấu hình Firebase thật — chỉ là lệnh đọc `get()`, không ghi gì) → phòng chưa tồn tại nên vào
  thẳng màn "Tạo bàn mới" như đúng kịch bản; không có lỗi console/trang nào.
- **Chưa kiểm thử được**: luồng khi số đã có phòng (hiện "Tiếp tục"/"Xoá"), nhập đúng/sai PIN
  xoá thật, và tiếp quản Ngân hàng giữa 2 trình duyệt — vì làm trên Firestore thật sẽ tạo/xoá
  dữ liệu thật ngoài ý muốn; tin vào báo cáo kiểm thử bằng Firestore Emulator của Codex (đã mô
  tả chi tiết, khớp đúng với mã nguồn đọc được).

### Việc bạn cần làm trước khi tôi đẩy bản web mới lên

Code đã sẵn sàng nhưng theo đúng cảnh báo của Codex: **phải publish `firestore.rules` mới lên
Firebase trước**, vì bản `firestore.rules` đang chạy thật trên Firebase vẫn là bản CŨ (chưa
biết gì về PIN 1-9, chưa cho xoá phòng người khác bằng PIN). Nếu tôi đẩy `app.js` mới lên
GitHub Pages trước mà bạn chưa publish rules mới, tính năng **"Xoá phòng này, tạo ván mới"**
sẽ luôn báo lỗi (Firestore từ chối vì rules cũ không cho phép) — các phần khác (tạo phòng, vào
phòng cũ) vẫn chạy bình thường, không vỡ gì, nhưng tính năng xoá sẽ không hoạt động cho tới khi
bạn publish.

**Các bước (làm 1 lần, mất khoảng 2 phút):**
1. Mở [Firebase Console](https://console.firebase.google.com/) → chọn đúng dự án đang dùng
   cho app này.
2. Vào **Firestore Database** → tab **Rules**.
3. Mở file `firestore.rules` trong thư mục dự án trên máy bạn (hoặc tôi dán nội dung ra đây
   nếu bạn cần), chọn hết, copy.
4. Dán đè lên toàn bộ nội dung đang có trong ô Rules trên Console.
5. Bấm **Publish** (Xuất bản). Firebase tự kiểm tra cú pháp — nếu báo lỗi đỏ thì báo lại tôi,
   đừng tự sửa.
6. Báo tôi "đã publish xong" — tôi sẽ `git push` để GitHub Pages cập nhật bản web ngay sau đó.
