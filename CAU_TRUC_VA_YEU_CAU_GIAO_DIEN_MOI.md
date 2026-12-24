# Tàu Xuyên Á — Cấu trúc hiện tại & Yêu cầu vẽ lại giao diện

> File này quét toàn bộ web app hiện tại (tính đến commit `35721f7`) để làm đầu vào cho Codex vẽ lại layout mới. Không phải code, chỉ mô tả. Giữ nguyên các quy tắc nghiệp vụ nêu ở phần 6 khi vẽ lại.

## 0. Bối cảnh — đọc trước khi thiết kế

- **Đây là app phụ trợ cho bàn cờ thật** (Cờ Tỉ Phú / "Tàu Xuyên Á"), không phải game chơi hết trên màn hình. Xúc xắc, di chuyển quân, rút thẻ đều làm trên bàn giấy thật. App chỉ thay cuốn **sổ ngân hàng**: ghi tiền, đất, thẻ đang giữ.
- **Chơi riêng trong nhóm bạn**, không công khai đại chúng. Không cần tối ưu SEO/branding/marketing, không cần onboarding cho người lạ. Có thể thiết kế thẳng theo thói quen của nhóm, ít giải thích dài dòng, ưu tiên tốc độ thao tác hơn là "dạy" người dùng mới.
- Một máy (điện thoại/iPad) do **Ngân hàng** cầm, ghi dữ liệu. Các máy khác của người chơi khác chỉ xem (có thể cùng phòng online qua Firebase hoặc xem tại chỗ cùng 1 máy đổi vai).
- Thiết bị mục tiêu: **điện thoại và iPad** là chính (không cần tối ưu riêng cho desktop, dù vẫn chạy được).
- Yêu cầu mới của chủ dự án khi vẽ lại layout:
  1. Không để bất kỳ khối nào quá to che hết màn hình, lấn vùng thao tác chính — người dùng cần thấy nhiều thông tin cùng lúc, không phải cuộn nhiều.
  2. Làm rõ ràng hơn ranh giới/hoạt động giữa **Ngân hàng** và **từng người chơi** (ai đang xem gì, ai được sửa gì).
  3. Tối ưu riêng cho khổ iPad và iPhone (không phải desktop-first rồi co lại).
  4. Trong 1 màn hình, người chơi cần nắm được gần hết thông tin đang chơi (tiền, đất, ai đang làm gì) mà không phải chuyển tab liên tục.

## 1. Ngăn xếp công nghệ & ràng buộc kỹ thuật

- HTML/CSS/JS thuần, **không build step**, không framework. Mở trực tiếp `index.html` chạy được offline (localStorage), online thì cần Firebase (Anonymous Auth + Firestore) qua CDN (`firebasejs 13.5.1`), và `qrcode-generator` cho QR mời.
- Font tự host: `Be` (`1.ttf`…`5.ttf`, các trọng số 400–800), không dùng font ngoài.
- Không có bộ test tự động, không CI. QC làm thủ công + Puppeteer tay.
- Host: GitHub Pages, tĩnh hoàn toàn.

## 2. Cấu trúc file hiện tại

```
index.html         # khung trang: header (logo, nav, nút cỡ chữ/theme/phòng), <main> rỗng JS render vào, <dialog id="dlg">, #toast
design.css          # 653 dòng — toàn bộ CSS, biến màu ở :root / [data-theme=dark]
ui.js               # icon SVG inline (hàm ico()), toggle theme/cỡ chữ, hiệu ứng chuyển tab/entrance, đồng bộ --top với chiều cao header
app.js              # 775 dòng — LÕI NGHIỆP VỤ (sổ, tiền, đất, thẻ) + TOÀN BỘ RENDER UI (template string nối trực tiếp)
data.js             # TILES (54 ô), GROUPS (6 màu), CARDS0 (81 thẻ Cơ Hội/Khí Vận/Định Mệnh), ART (ảnh minh họa theo ô)
firebase-config.js  # firebaseConfig của chủ dự án
firestore.rules     # luật Firestore: ai cũng đọc được rooms/{roomId} nếu biết mã, chỉ hostUid ghi được "s", PIN hash ở subcollection private
board.webp          # ảnh bàn cờ 2000×1733, dùng làm nền SVG bản đồ
art/*.jpg           # ảnh "bìa ghế" minh họa theo địa danh (dùng làm nền thẻ người chơi)
cards/*.jpg, cards/assets/*.jpg  # ảnh 81 thẻ CH/KV/ĐM, ảnh "thẻ bài" cho từng ô đất
1.ttf…5.ttf, OFL.txt # font Be
```

Toàn bộ UI được **render bằng chuỗi HTML trong app.js** (không có component framework), rồi gán vào `#v`, `#nav`, `#bk`, `#roomTools`, `#demo`. Mỗi lần đổi state gọi `draw()` để render lại toàn bộ view hiện tại.

## 3. Mô hình dữ liệu (giữ nguyên bắt buộc)

Biến toàn cục `S` là một ván chơi:

```
S.v        = 2 (số version, dùng để phát hiện dữ liệu cũ)
S.players  = [{id, name, cover, init, cash, hold:["CH13",...], out}]
S.own      = { "9": {o: 0, l: 2} }   // ô 09 thuộc người 0, l = số Hotel (0..4), 5 = Resort
S.bank     = {who: 0 | "x", name, dep, term}   // "x" = người ngoài bàn giữ Ngân hàng, tên ở `name`
S.cards    = [{id, n, d, off}]       // kho 81 thẻ, có thể Ngân hàng thêm/sửa/ẩn
S.led      = [...]                   // sổ cái, từng dòng có i, h, w, d, x, t, v, r, c, out
```

- Mọi thay đổi tiền/đất/thẻ **phải** qua `write(w, d, x, o)` — không sửa thẳng `cash`/`own`. `revoke(i)` thêm dòng ngược, không xóa dòng cũ. `ok()` kiểm tra sổ khớp.
- `S.led` quá 600 dòng thì gộp 100 dòng cũ nhất vào vốn đầu (`init`).
- Không được phá vỡ các hàm này khi vẽ lại giao diện — chỉ đổi cách hiển thị, không đổi cấu trúc dữ liệu hay luồng ghi sổ.

## 4. Chế độ xem & phân quyền (phần cần "làm rõ hơn" theo yêu cầu)

Biến `mode` (`'bank'` | `'watch'`) xác định máy này có quyền ghi Firestore hay không (so khớp `auth.uid` với `hostUid` của phòng). Biến `role` (`'bank'` | `'player'`) là **góc nhìn đang chọn trên máy đó**, độc lập với quyền ghi:

| mode (quyền ghi — theo máy) | role (đang xem) | Ý nghĩa |
|---|---|---|
| bank | bank | Máy Ngân hàng, đang ở giao diện Ngân hàng — có mọi nút sửa |
| bank | player | Máy Ngân hàng nhưng bấm "Xem thử giao diện người chơi" — chỉ xem, không sửa được (để demo hoặc máy Ngân hàng tự xem tài sản mình) |
| watch | player | Máy người chơi/khán giả — luôn chỉ xem (`ro()` = read-only = true) |

- Hàm `ro()` = `mode==='watch' || role==='player'` quyết định ẩn/hiện toàn bộ nút sửa.
- `NAV()` đổi hẳn bộ tab tùy `ro()`:
  - Ngân hàng (`!ro()`): **Tiền | Bản đồ | Sổ thu chi | Bàn chơi**
  - Người chơi/xem (`ro()`): **Của tôi | Cả bàn | Bản đồ | Sổ thu chi**
- Header có `#bk`: với máy Ngân hàng là công tắc 2 nút "Ngân hàng / Người chơi" để đổi `role` tại chỗ; với máy xem là dòng chữ "Ngân hàng: <tên>" + nút "Nhận quyền bằng PIN".
- `#roomTools`: nút "Vào phòng" (nhập mã) khi chưa có `roomId`; nút "Mời bạn" (QR + link) khi đã có phòng và đang ghi được.
- Đây chính là chỗ user muốn làm rõ hơn: **hiện tại ranh giới "ai đang là Ngân hàng / ai chỉ xem / ai là ghế nào" nằm rải rác ở nhiều chỗ nhỏ** (chữ nhỏ trong `#bk`, badge "Ngân hàng" trên thẻ người chơi, dòng chữ nhỏ ở tab Bàn chơi) — thiết kế mới nên gom thành 1 vùng nhận diện vai trò rõ ràng, luôn thấy được, không phải đọc chữ nhỏ.

## 5. Các màn hình (tab) hiện tại — mô tả chi tiết để vẽ lại

Header cố định (sticky) gồm: logo tròn 44px + tên app + dòng phụ `#pcount` ("Phòng A7K9P2 · 4 người"), `nav` (tab chính), cụm công cụ bên phải (nút cỡ chữ Aa, nút theme sáng/tối, `#bk`, `#roomTools`). Trên điện thoại/màn hẹp, `nav` lọt xuống dưới cùng màn hình thành thanh tab cố định 4 nút có icon.

### 5.1 Tab "Tiền" (`vTien`, chỉ Ngân hàng thấy) — màn hình chính khi vào bàn
Bố cục 2 cột trên iPad/desktop (`.money`: cột trái linh hoạt, cột phải cố định ~36%), xếp dọc trên điện thoại:
- **Cột trái "Người chơi"**: tiêu đề + đếm số người + 3 nút công cụ (chuyển card⇄danh sách gọn, xóa người chơi, thêm người chơi) → lưới `#ps` các **thẻ người chơi** (`playerCard`): ảnh bìa địa danh làm nền mờ dần, tên (bấm vào mở hồ sơ), "Tổng tài sản" nổi bật, 2 ô nhỏ Tiền mặt / Giá trị đất, thanh tỉ lệ vàng/xanh, dòng chân thẻ (số đất · số thẻ đang giữ) + 2 nút tròn −/+ cộng trừ tiền nhanh (hoặc nút "huỷ" nếu đang có khoản tạm ghi). Lưới này **tự co giãn** (hàm `fitSeats()`) theo số người (2–10+) và chiều cao khả dụng để vừa 1 màn hình không cuộn — có 6 mức "density" (full/medium/small/mini/slim/strip) tự chuyển.
  - Dưới cùng: nút nhỏ "Đổi người giữ ngân hàng".
- **Cột phải "Chuyển tiền"** (`transfer`, dính/sticky khi cuộn): chọn **Từ → Đến** (Ngân hàng / 1 người / Cả bàn, có thể loại trừ từng người khi chọn "Cả bàn"), ô nhập số tiền (bàn phím số riêng hoặc 4 nút nhanh 50/100/200/300), dòng tóm tắt giao dịch, ghi chú tuỳ chọn, nút "Chuyển". Trên điện thoại khối này có thể thu gọn thành 1 thanh đỏ mỏng để nhường chỗ cho danh sách người chơi.
  - Có chế độ "Máy tính" thủ công (`#calc`) thay cho `transfer` khi đang sửa 1 dòng sổ cũ hoặc có khoản ghi dở: bàn phím 4×5, các nút nhanh "Tiền thuê/Thẻ/Qua ô 01 300/Vé tàu 300/Viện phí 200/Vé máy bay 200/Voucher 100", dòng tóm tắt, ô ghi chú, nút "Ghi vào sổ".
- **Hồ sơ 1 người** (dialog `whoDlg`): tổng tài sản chia theo loại (đất, ga, cửa hàng, tiền mặt, giá trị bán hết đất, đã thu/đã chi), danh sách đất đang có (ảnh nhỏ + tên ô + giá/thuê), nút "+ Thêm đất" xổ xuống, danh sách thẻ đang giữ + nút "+ Thêm thẻ", nút xem lịch sử, nút xoá người chơi.

### 5.2 Tab "Bản đồ" (`vMap`) — dùng chung cho cả hai vai
2 cột trên màn rộng (`.atlas`), 1 cột trên điện thoại:
- **Trái**: SVG bàn cờ (ảnh `board.webp` làm nền, vẽ đè vòng tròn màu người chơi + số Hotel tại các ô đã bán, vòng tròn giữa bàn hiện "x/33 đã có chủ"), toàn bộ 54 ô là vùng bấm được (bấm ô đất mở `tileDlg`, bấm ô "Cơ hội/Khí vận/Định mệnh" mở `deckDlg`).
- **Phải**: ô tìm kiếm (theo số ô/tên địa danh/chủ đất, hỗ trợ gõ không dấu), 3 nút mở nhanh bộ thẻ, danh sách cuộn riêng tất cả 33 ô đất có thể mua (ảnh nhỏ, tên, giá/thuê hiện tại, chủ sở hữu).
- **Dialog ô đất** (`tileDlg`): ảnh "thẻ bài" lớn (từ `cards/assets/`) + (nếu Ngân hàng) các thao tác mua / ai trả thuê / xây Hotel / bán-phá Hotel / điều chỉnh do thẻ bài / sang tên. Người chơi chỉ xem thông tin, không có nút thao tác.

### 5.3 Tab "Sổ thu chi" (`vSo`) — dùng chung cho cả hai vai
2 cột (Sổ thu chi | Tổng tài sản mọi người) trên màn rộng; trên điện thoại gộp lại và có 2 nút chuyển đổi "Sổ thu chi / Tổng tài sản" ở trên cùng.
- Sổ: lọc theo người chơi, mỗi dòng hiện nội dung, số dòng, giờ, số dư còn lại (nếu đang lọc), các thay đổi tiền; nút "Thu hồi"/"Sửa" cho Ngân hàng.
- Tổng tài sản: xếp hạng người chơi theo tổng tài sản, thanh tỉ lệ tiền mặt/đất, dòng "Sổ khớp / Sổ lệch" (kết quả `ok()`).

### 5.4 Tab "Bàn chơi" (`vBan`, chỉ Ngân hàng) — quản trị bàn & phòng online
2 cột: "Người trong bàn" (danh sách người chơi + vai trò, nút thêm/đổi ngân hàng/đổi tên-ảnh/chuyển tài sản/xoá) | "Ngân hàng đang là ai" + "Chia sẻ bàn chơi" (trạng thái đồng bộ, nút tạo phòng online / xem QR+link mời, nút xem thử giao diện người chơi) + khối gấp "Chơi lại / Tạo bàn mới".

### 5.5 Tab "Của tôi" (`vToi`) & "Cả bàn" (`vCa`) — chỉ bên người chơi/khán giả thấy
- "Của tôi": nếu chưa chọn ghế thì hiện danh sách chọn "Bạn là ai?". Đã chọn thì: thẻ ví (`wallet`, nền ảnh địa danh) hiện tiền mặt/giá trị đất/tổng tài sản, thẻ đang giữ, danh sách đất của mình, 6 giao dịch gần nhất + nút "Xem đầy đủ".
- "Cả bàn": lưới tất cả thẻ người chơi (`pcard(i, readonly=true)`) xếp theo tổng tài sản giảm dần, chỉ xem, không có nút sửa.

### 5.6 Dialog dùng chung
- `ask()/show()`: hộp thoại modal full-featured (form hoặc nội dung tĩnh), trên điện thoại trượt lên từ đáy màn hình (bottom sheet, bo góc trên).
- Hộp "Tên và ảnh bìa" (`editProfile`): xem trước tên+ảnh theo thời gian thực, lưới chọn 1 trong ~38 ảnh bìa.
- Hộp "Cộng/Trừ tiền nhanh" (`stage`→dialog): số tiền đang nhập lớn, 4 nút nhanh, bàn phím số, xem trước số dư sau khi cộng/trừ.
- Toast (`#toast`): thông báo nổi trên cùng, có nút "Hoàn tác" khi áp dụng.

## 6. Quy tắc PHẢI giữ khi vẽ lại giao diện (đưa thẳng cho Codex)

1. **Không đổi cấu trúc dữ liệu `S`** và các hàm lõi: `write`, `revoke`, `ok`, `newBook`, `rent`, `val`, `resale`, `total`, `land`. Giao diện mới chỉ đổi cách hiển thị/bố cục, gọi lại đúng các hàm này.
2. **Không đổi luồng Firebase** (`connect`, `send`/`flush`, `got`, `createRoom`, PIN claim) — đây là phần đồng bộ nhiều máy, rất dễ vỡ nếu sửa nhầm. Nếu layout mới cần thêm chỗ hiển thị trạng thái đồng bộ, chỉ thêm UI đọc các biến `mode/ready/netErr/roomId`, không sửa logic.
3. Giữ phân biệt rõ 2 trục quyền: **mode (máy nào được ghi)** và **role (đang xem với tư cách gì)** — xem mục 4.
4. Giữ nguyên tư duy "ghi sổ, không ghi đè": mọi sửa đổi tiền/đất/thẻ tạo 1 dòng sổ mới, có thể thu hồi.
5. Giữ tối đa 10 người chơi hoạt động cùng lúc (`MAX=10`), tối đa 30 ghế kể cả người đã rời bàn.
6. Giữ 44px làm cỡ chạm tối thiểu (hiện có ở CSS `min-height:44px` khắp nơi) — vẽ layout mới vẫn phải đảm bảo vùng chạm đủ lớn trên iPhone/iPad.
7. Giữ cỡ chữ tuỳ chỉnh (14/16/18/20px) và theme sáng/tối hoạt động trên mọi màn hình mới.
8. 81 thẻ bài + 54 ô đất + ảnh minh hoạ (`data.js`, `art/`, `cards/`) không đổi nội dung, chỉ đổi cách trình bày nếu cần.

## 7. Gợi ý phạm vi cho lần vẽ lại này (không bắt buộc, chỉ để tham khảo khi giao việc)

- Các file được phép viết lại hoàn toàn: `index.html`, `design.css`, `ui.js`, phần **render UI** trong `app.js` (các hàm bắt đầu bằng `v...`, `pcard`, `transfer`, các hàm mở dialog).
- Các file/phần **không đụng vào**: `data.js`, `firebase-config.js`, `firestore.rules`, mọi ảnh (`art/`, `cards/`, `board.webp`), font, và phần lõi nghiệp vụ của `app.js` liệt kê ở mục 6.
- Trọng tâm cần cải thiện theo đúng yêu cầu gốc:
  - Thiết kế lại sao cho **1 màn hình (không cuộn, hoặc cuộn tối thiểu)** trên iPhone/iPad vừa thấy: ai đang chơi + tiền/đất của họ + khối thao tác chính (chuyển tiền hoặc xem bản đồ) — hiện bản đồ (`board.webp`) khi hiện không được để che hết, cần có khung cố định không phình to quá tỉ lệ màn hình.
  - Tách rõ 1 khu vực "đang là ai / đang xem với vai gì / Ngân hàng đang là ai" cố định, dễ thấy ngay cả khi cuộn, thay vì để rải rác trong header nhỏ.
  - Giữ thao tác Ngân hàng (cộng/trừ/chuyển tiền) nhanh gọn, ít bước chạm hơn nếu có thể, vì đây là hành động lặp lại nhiều nhất trong 1 ván.
