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
- Phòng online dùng Firebase Anonymous Auth và Cloud Firestore. Mỗi phòng có link `?room=XXXXXX` và mã QR để mời người chơi.
- Dữ liệu cục bộ của phòng và ghế người chơi lưu theo từng mã phòng, ở khóa `tau-xuyen-a-room-XXXXXX` và `tau-xuyen-a-room-XXXXXX-me`.
- `connect()` đăng nhập ẩn danh và nghe `onSnapshot`. `send()` / `flush()` gửi sổ với `{merge:true}`. `got()` nhận sổ và xác định quyền Ngân hàng từ `hostUid`.
- Document `rooms/{roomId}` chứa `roomId`, `hostUid`, `dev`, `at`, `createdAt`, `s`. Hash PIN lưu riêng ở `rooms/{roomId}/private/pin`. Firestore Rules chặn người chơi đọc hash và yêu cầu chứng thực đúng PIN trong cùng batch cập nhật `hostUid`.
- PIN gốc chỉ hiện cho Ngân hàng trong tab đã tạo phòng hoặc nhập PIN để nhận quyền. Hãy lưu lại PIN trước khi đóng hoặc tải lại tab.

### Thiết lập Firebase

1. Trong Firebase Console, bật Authentication → Sign-in method → Anonymous.
2. Tạo Firestore Database nếu chưa có. Trong tab Rules, dán nội dung `firestore.rules` hiện tại và bấm Publish.
3. App sử dụng cấu hình trong `firebase-config.js`.
4. Mở app qua HTTPS (GitHub Pages) hoặc localhost để tạo phòng, dùng QR và tính hash PIN. Có thể mở file `index.html` trực tiếp để chơi offline.
5. Mở link phòng trên một trình duyệt khác để thử đồng bộ. Gõ `ok()` trong Console để kiểm tra sổ.

## Đưa lên GitHub Pages

Đẩy cả thư mục lên một repo, vào **Settings > Pages**, chọn nhánh `main`, thư mục `/ (root)`.
