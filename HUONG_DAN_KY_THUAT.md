# Hướng dẫn kỹ thuật — Tàu Xuyên Á: sổ Ngân hàng

> File này trước đây là `README.md`. Quy ước vai trò và quy trình làm việc của dự án nằm ở [`README.md`](README.md); file này chỉ nói về kỹ thuật (chạy app, cấu trúc file, dữ liệu).

Web app đi kèm bàn cờ thật. Xúc xắc, lượt chơi và rút thẻ làm trên bàn; app ghi tiền, đất, thẻ đang giữ và lịch sử.

HTML, CSS và JavaScript thuần. Không cần cài gói, không cần bước build.

## Chạy trên máy

- Cách nhanh: mở `index.html` bằng trình duyệt.
- Trong VS Code: cài tiện ích **Live Server** (VS Code sẽ gợi ý), chuột phải `index.html`, chọn **Open with Live Server**. Trang tự tải lại khi lưu file.

Thử trên khổ điện thoại: F12, rồi Ctrl+Shift+M (Mac: Cmd+Shift+M).

## Các file

| File | Nội dung |
| --- | --- |
| `index.html` | Khung trang và toàn bộ CSS. Màu nằm ở `:root` |
| `app.js` | Phần sổ ở đầu file, giao diện ở phần sau |
| `photos.js` | Đọc và ghi ảnh riêng của ghế, cắt và nén ảnh ngay trên máy |
| `data.js` | 54 ô (`TILES`), 6 nhóm màu (`GROUPS`), 81 thẻ (`CARDS0`) |
| `board.webp` | Ảnh bàn cờ, 1500 px ngang |

## Tìm nhanh trong `app.js`

| Muốn sửa | Tìm |
| --- | --- |
| Số người tối đa | `MAX` |
| Khoản cố định (qua ô 01, vé tàu...) | `PRE` |
| Màu người chơi | `COL` |
| Cách tính tiền thuê | `function rent` |
| Giá trị đất (giá mua + tiền xây) | `const val` |
| Trang Tiền, Đất, Thẻ, Sổ, Bàn | `vTien`, `vDat`, `vThe`, `vSo`, `vBan` |
| Trang của người chơi | `vToi`, `vCa` |
| Bấm nút thì làm gì | `const A={` (khớp với `data-a` trên nút) |
| Nút người chơi được phép bấm | `VIEW` |
| Vị trí ô trên ảnh bàn cờ | `const XY` |

## Dữ liệu

Mọi thứ của một ván nằm trong biến `S`:

```
S.players  [{id, name, init, cash, hold: ["CH13"], out}]
S.own      { "9": {o: 0, l: 2} }          ô 09 của người 0, có 2 Hotel (l = 5 là Resort)
S.bank     {who: 0 hoặc "x", name, dep, term}   "x" là người không chơi, tên ở name
S.cards    [{id, n: tên, d: nội dung, off: đang ẩn}]
S.led      sổ, mỗi phần tử là một dòng
```

Một dòng sổ:

```
i    số dòng             d    tiền thay đổi {idNgười: số}
h    thời điểm           x    đất thay đổi [{n: ô, b: trước, a: sau}]
w    nội dung            t    thẻ giữ thay đổi [{c: mã, b: trước, a: sau}]
v    1 nếu đã thu hồi    r    là dòng thu hồi của dòng số mấy
```

Quy tắc cần giữ khi sửa code:

- Mọi thay đổi tiền, đất, thẻ giữ đều đi qua `write(...)`. Đừng sửa thẳng `cash` hay `own`, nếu không sổ sẽ lệch.
- Thu hồi dùng `revoke(số dòng)`: thêm dòng ngược lại, không xóa dòng cũ.
- `ok()` trả về `true` khi số dư mọi người khớp sổ. Gõ `ok()` trong Console để kiểm tra.
- Chữ do người dùng nhập phải qua `esc(...)` trước khi ghép vào HTML.
- Sổ quá 600 dòng thì 100 dòng cũ nhất được gộp vào vốn ban đầu.

## Lưu và đồng bộ

- Bàn offline lưu trong `localStorage`, khóa `tau-xuyen-a-2`. Xóa khóa này để về bàn mẫu.
- Phòng online dùng Firebase Anonymous Auth và Cloud Firestore. Mỗi phòng có link `?room=X` và mã QR để mời người chơi.
- Dữ liệu cục bộ của phòng và ghế người chơi lưu theo từng mã phòng, ở khóa `tau-xuyen-a-room-X` và `tau-xuyen-a-room-X-me`.
- `connect()` đăng nhập ẩn danh và nghe `onSnapshot`. `send()` / `flush()` gửi sổ với `{merge:true}`. `got()` nhận sổ và xác định quyền Ngân hàng từ `hostUid`.
- Document `rooms/{roomId}` chứa `roomId`, `hostUid`, `dev`, `at`, `createdAt`, `s`. Hash PIN lưu riêng ở `rooms/{roomId}/private/pin`. Firestore Rules chặn người chơi đọc hash và yêu cầu chứng thực đúng PIN trong cùng batch cập nhật `hostUid`.
- PIN gốc hiện một lần trong hộp mời sau khi tạo phòng. Hãy lưu lại PIN trước khi đóng hộp thoại.

### Ảnh bìa của phòng trực tuyến

Người chơi chọn ghế, mở **Của tôi → Tên và ảnh bìa**. Ngân hàng có thể vào **Bàn chơi**, chọn ghế và mở **Tên và ảnh bìa**. Chọn **Tải ảnh lên**, kéo ảnh trong khung vuông, chỉnh thanh thu phóng rồi bấm **Lưu thay đổi**. Dùng **Xoá ảnh riêng** rồi lưu để cả bàn quay về ảnh minh hoạ. Bàn cục bộ vẫn dùng thư viện ảnh có sẵn.

- `photos.js` nén vùng đã chọn thành JPEG 160 × 160. Trình duyệt cần đọc được định dạng file đầu vào. Nếu máy không đọc được HEIC, thử chọn ảnh JPEG hoặc PNG.
- Mỗi ghế có một tài liệu `rooms/{roomId}/photos/{playerId}`. Trường `data` là JPEG dạng data URL dưới 80.000 ký tự. `at` là giờ máy chủ và `createdAt` xác định ván theo thời điểm tạo phòng. Một listener riêng cập nhật ảnh khi phòng thay đổi ảnh, độc lập với sổ `s`.
- Giao diện cho người chơi sửa ghế đã chọn và cho Ngân hàng sửa mọi ghế. Rules áp dụng mô hình nhóm bạn tin nhau. Tài khoản đã đăng nhập biết số phòng tồn tại có thể đọc và sửa ảnh các ghế. Rules giới hạn ID ghế 0–29 và chỉ nhận dữ liệu đúng mẫu JPEG.
- Khi xoá phòng bằng PIN, ứng dụng xoá cả 30 đường dẫn ảnh có thể có trong cùng giao dịch. Khi phát hành, Publish `firestore.rules` trước rồi mới đưa bản web có `photos.js` lên.

### Thiết lập Firebase

1. Trong Firebase Console, bật Authentication → Sign-in method → Anonymous.
2. Tạo Firestore Database nếu chưa có. Trong tab Rules, dán nội dung `firestore.rules` hiện tại và bấm Publish.
3. App sử dụng cấu hình trong `firebase-config.js`.
4. Mở app qua HTTPS (GitHub Pages) hoặc localhost để tạo phòng, dùng QR và tính hash PIN. Có thể mở file `index.html` trực tiếp để chơi offline.
5. Mở link phòng trên một trình duyệt khác để thử đồng bộ. Gõ `ok()` trong Console để kiểm tra sổ.

### Chọn và quản lý phòng

- Dùng **Vào** hoặc **Bàn chơi → Tạo bàn mới**, chọn một số từ 1 đến 9. Nếu phòng đã có người dùng, chọn **Tiếp tục** để vào phòng. Link mời và QR vào thẳng bàn. Các link cũ dùng mã nhiều chữ số hết hiệu lực.
- Để thay ván, chọn **Xoá phòng này, tạo ván mới**. Chọn đúng PIN sẽ xoá ngay sổ trên Firestore, kể cả khi sau đó đóng màn hình tạo bàn. Ứng dụng sinh PIN mới khi tạo lại cùng số. Lưu PIN trước khi đóng tab.
- Trên máy chỉ xem, chọn **PIN** và bấm một số từ 1 đến 9 để giữ Ngân hàng. Firestore kiểm tra chứng thực trong cùng giao dịch với thao tác đổi quyền hoặc xoá phòng. PIN sai cho phép chọn lại.
- Firestore giữ các tài liệu con sau khi xoá. Rules chỉ cho ghi lại `private/pin` khi phòng trống và tạo lại trong cùng giao dịch. Khi cập nhật, phát hành `firestore.rules` mới trước bản web. Các phòng cũ nhiều chữ số vẫn còn trên Firestore và có thể dọn thủ công trong Console.

## Đưa lên GitHub Pages

Đẩy cả thư mục lên một repo, vào **Settings > Pages**, chọn nhánh `main`, thư mục `/ (root)`.
