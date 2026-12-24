# Task 010 — Người chơi tự tải ảnh bìa riêng (cả bàn cùng thấy)

## Bối cảnh
Hiện tại ảnh bìa (`cover`) của mỗi ghế chỉ được **chọn từ bộ ảnh minh hoạ có sẵn** trong `art/` (mảng `covers`, định nghĩa ở `app.js` dòng ~72). Ai cũng chọn được qua `editProfile()`:
- **Ngân hàng** chọn cho một ghế bất kỳ → lưu vào `S.players[i].cover`, đồng bộ Firebase, cả bàn thấy (dòng ~96-100).
- **Người chơi** tự đổi tên/ảnh cho chính ghế mình (`!host` nhánh) → chỉ lưu `localStorage` trên máy họ (dòng 99: `if(!host){localStorage.setItem(...);return}`), người khác **không** thấy — đúng dòng chữ hiển thị trong dialog: "Chỉ hiển thị trên máy này. Ngân hàng có thể đổi cho cả bàn."

Chủ dự án muốn: **người chơi tự tải lên ảnh thật từ thư viện ảnh trên điện thoại/máy của họ** (không chỉ chọn trong bộ có sẵn), và ảnh đó phải hiện ra cho **cả bàn** cùng thấy — giống kiểu "vào tài khoản, tự chỉnh sửa thông tin cá nhân, đổi ảnh đại diện".

## Vì sao KHÔNG nhúng ảnh vào chỗ đang lưu sổ tiền
Toàn bộ trạng thái ván chơi (`S`) được lưu làm **một chuỗi JSON duy nhất** trong field `s` của **một tài liệu Firestore** `rooms/{roomId}` (xem `createRoom()` và `flush()` trong `app.js`). Tài liệu này được ghi lại **sau mỗi hành động ghi sổ** (mỗi lần chuyển tiền, thu tiền thuê, mua đất...), và mọi máy khác đang xem bàn (`onSnapshot`) tải lại **toàn bộ** tài liệu này mỗi khi nó đổi.

→ Nếu nhét ảnh (dù đã nén) thẳng vào `S.players[i]`, ảnh của **tất cả mọi người** sẽ bị gửi lại và tải lại ở **mọi máy** sau **mỗi giao dịch tiền**, dù ảnh chẳng đổi gì cả. Rất lãng phí băng thông và làm chậm cảm giác "gõ là thấy ngay" của sổ tiền.

**→ Bắt buộc dùng một tài liệu Firestore RIÊNG cho ảnh**, tách khỏi luồng đồng bộ sổ tiền, ví dụ subcollection `rooms/{roomId}/photos/{playerId}`. Tài liệu này chỉ đổi khi đúng người đó đổi ảnh — không bị kéo theo mỗi lần có giao dịch.

## Yêu cầu chức năng
1. Trong dialog `editProfile()` (mở từ nút ghi chú cạnh "Tổng tài sản" ở `vToi()`, và từ việc Ngân hàng bấm vào từng ghế), thêm lựa chọn **"Tải ảnh lên"** bên cạnh bộ ảnh minh hoạ có sẵn (`coverPicker()`), cho CẢ Ngân hàng (đổi ảnh ghế bất kỳ) lẫn người chơi (đổi ảnh ghế của chính mình).
2. Khi chọn "Tải ảnh lên": mở hộp chọn file ảnh (`<input type="file" accept="image/*">`, **không giới hạn định dạng cụ thể nào** — người chơi chọn bất kỳ ảnh nào đang có trong thư viện/máy của họ, JPEG, PNG, HEIC, WebP... đều nhận hết). Web app **tự động** lo phần còn lại, người chơi không cần tự chỉnh sửa/resize ảnh trước:
   - **Cho người chơi tự chọn vùng ảnh muốn hiển thị** trước khi lưu, vì ảnh gốc thường khác tỉ lệ vuông (ví dụ ảnh dọc 1000×2000) — nếu tự động cắt theo tâm ảnh (center crop) có thể cắt mất mặt người hoặc phần quan trọng. Thêm 1 bước xem trước đơn giản: hiện khung vuông cố định đè lên ảnh đã chọn, cho phép **kéo ảnh qua lại** để dời vùng hiển thị vào trong khung, và **thu/phóng** (kéo thanh trượt zoom, hoặc chụm 2 ngón trên di động) để chọn mức zoom — không cần công cụ crop nhiều nút phức tạp, chỉ cần kéo + thu phóng là đủ. Bấm "Lưu" mới chốt vùng đã chọn.
   - Sau khi chốt vùng hiển thị, **bắt buộc nén/resize bằng canvas ngay trên trình duyệt** trước khi lưu — mục tiêu: ảnh vuông khoảng 160×160px, xuất JPEG chất lượng vừa phải, sao cho chuỗi base64 cuối cùng nằm trong khoảng vài chục KB (không để lọt ảnh gốc vài MB từ thư viện ảnh vào Firestore).
   - Nếu trình duyệt không đọc được định dạng ảnh đó (hiếm, ví dụ vài file HEIC cũ trên máy không phải iPhone/iPad) thì báo lỗi rõ ràng kiểu "Ảnh này không dùng được, hãy thử ảnh khác" — không được để treo hoặc trắng trang.
   - Việc nén luôn áp dụng sau khi chốt vùng ảnh, không có lựa chọn "giữ ảnh gốc" — vì mục tiêu là luôn nằm trong kích thước web app cho phép, không phụ thuộc người chơi tự biết giới hạn.
3. Lưu ảnh đã nén vào `rooms/{roomId}/photos/{playerId}` (field ví dụ `{data: "data:image/jpeg;base64,...", at: serverTimestamp}`), **không** lưu vào field `s` của tài liệu `rooms/{roomId}` chính.
4. Tải ảnh về hiển thị: mở một `onSnapshot` RIÊNG cho subcollection `photos` (độc lập với listener của tài liệu sổ chính), cập nhật ảnh hiển thị ở `pcard()`, `vToi()`, `seatAvatar()`, map, roster... mọi chỗ đang dùng `look(i).cover`/`art/${cover}.jpg` — ưu tiên hiện ảnh tự tải (nếu có) thay cho ảnh minh hoạ có sẵn.
5. Nếu người chơi **chưa từng tải ảnh riêng**, vẫn hiện đúng ảnh minh hoạ có sẵn (`cover`) như hiện tại — tính năng mới chỉ là lựa chọn THÊM, không bắt buộc, không phá luồng cũ.
6. Cho phép xoá ảnh đã tải, quay về dùng ảnh minh hoạ có sẵn.
7. `firestore.rules`: thêm rule cho `match /rooms/{roomId}/photos/{playerId}` — cho phép người dùng đã đăng nhập ẩn danh **và đang ở đúng phòng đó** (phòng `roomId` tồn tại) tạo/sửa tài liệu ảnh của **bất kỳ ghế nào** (nhóm chơi đều là bạn bè quen biết nhau, không cần khoá chặt theo từng ghế — giữ đúng tinh thần bảo mật "chỉ nhóm bạn chơi" đã thống nhất từ các task trước). Giới hạn kích thước field `data` trong rule (ví dụ dưới ~80.000 ký tự) để tránh ai đó vô tình/cố ý nhét ảnh quá to.
8. Khi xoá cả phòng (task 009 — "Xoá phòng này, tạo ván mới"), **dọn luôn** subcollection `photos` của phòng đó trong cùng thao tác, để không để lại rác ảnh mồ côi.

## PHẢI giữ nguyên
- Không đổi field `s`/luồng `flush()`/`send()` hiện tại của sổ tiền — tính năng ảnh đi theo đường hoàn toàn riêng.
- Không đổi `data.js`, `firebase-config.js`, các hàm lõi `write/revoke/ok/rent/total/land`.
- Ảnh minh hoạ có sẵn (`covers`, `art/*.jpg`) và luồng chọn ảnh cũ vẫn hoạt động y như trước cho ai không muốn tự tải ảnh.
- Vẫn tối ưu cho iPad/iPhone — hộp chọn ảnh, xem trước, nút xoá ảnh phải dùng tốt trên di động (file input kiểu `capture`/thư viện ảnh chuẩn của trình duyệt di động).

## Việc Dev cần làm thêm sau khi code xong (không làm qua code được)
Sau khi Codex cập nhật `firestore.rules`, **chủ dự án phải tự vào Firebase Console → Firestore → Rules, dán đè bản mới và bấm Publish** trước khi BA/QC deploy bản web tương ứng — giống hệt bước đã làm ở task 009.

## Trạng thái
Đã triển khai tại máy Dev, chờ QC và Publish Rules trên Firebase thật.

## Dev log (Codex)

- Ảnh riêng của phòng trực tuyến được lưu ở `rooms/{roomId}/photos/{playerId}` bằng listener riêng. Kéo hoặc dùng phím mũi tên để căn khung, thanh trượt thu phóng 1–4 lần. Khi lưu, canvas xuất JPEG 160 × 160, chất lượng 0,82. Bàn cục bộ vẫn dùng bộ ảnh minh hoạ.
- Ảnh cập nhật tại thẻ ghế, ví cá nhân, hồ sơ, danh sách gọn, bảng xếp hạng, màn chọn ghế và chú giải bản đồ. Khi chơi lại bỏ ghế đã rời, ảnh đi theo người còn chơi. Xoá phòng bằng PIN dọn cả các đường dẫn ảnh ghế 0–29 trong cùng giao dịch. Không đổi các hàm sổ hoặc dữ liệu ảnh minh hoạ.
- Chrome với Firebase Auth và Firestore Emulator, ba phiên riêng. Người chơi và Ngân hàng đều tải được ảnh. Ảnh dọc 1000 × 2700 sau kéo và thu phóng cho đúng vùng chọn. Đọc lại JPEG 160 × 160, chuỗi ảnh minh hoạ thử nghiệm 15.383 ký tự. File lỗi báo ngay, chọn lại được. Đã thử tải lại trang, xoá ảnh, đổi ảnh khi chơi lại và tái tạo phòng trùng số.
- Dữ liệu phòng giữ nguyên sau khi người chơi chỉ lưu ảnh. Ghi tiền đồng bộ vẫn giữ nguyên tài liệu ảnh. Rules chặn dữ liệu sai định dạng, quá cỡ, sai phiên phòng, sai số ghế và phòng chưa tồn tại. Chạy lại task 009 trên Emulator đạt các luồng 1–9, tiếp tục, PIN, xoá và tạo lại.
- WebKit giả lập cảm ứng ở 375 × 812, 820 × 1180, 1180 × 820 với cỡ chữ Lớn. Đã thử chọn file, thu phóng, lưu và xoá. Sửa lỗi thanh vai trò che tab Bàn chơi trên iPad dọc. Chưa kiểm thử trên thiết bị iOS thật.
- Khi deploy web cần đưa lên cả `photos.js`, `index.html`, `app.js` và `design.css` sau khi Publish `firestore.rules`.
