# 007 — Áp dụng giao diện mới (nền tối, rõ vai trò) từ bộ thiết kế SVG

**Trạng thái:** Xong

## Yêu cầu gốc

Chủ dự án: "đổi giao diện lại lần nữa giúp tôi nhé", kèm thư mục thiết kế tại
`/Users/admin/Downloads/Tau-Xuyen-A-SVG` (trên máy đang chạy Dev/Codex). Thư mục này **không nằm trong repo**, không copy vào dự án — Codex đọc trực tiếp từ đường dẫn trên để xem chi tiết bố cục, rồi dựng lại bằng code (HTML/CSS thuần), không nhúng hay tham chiếu các file SVG/ảnh đó vào sản phẩm.

## 1. Bộ tài liệu thiết kế — cấu trúc

```
Tau-Xuyen-A-SVG/
├── Huong-dan.txt                 # quy tắc màu, quyền, bàn giao (trích dưới đây)
├── Tau-Xuyen-A-Prototype.html    # bản mẫu điều hướng được (mở bằng trình duyệt, bấm qua lại
│                                   các màn hình bằng ←/→, Esc quay lại) — xem TƯƠNG TÁC ở đây
├── Tau-Xuyen-A-Tong-Quan.svg     # ảnh tổng quan toàn bộ 103 màn hình
├── iPhone/        (430 × 932)    # 103 file .svg, mỗi file 1 trạng thái màn hình
├── iPad-Doc/      (820 × 1180)   # cùng 103 trạng thái, bố cục dọc iPad
└── iPad-Ngang/    (1180 × 820)   # cùng 103 trạng thái, bố cục ngang iPad
```

File cùng số thứ tự ở cả 3 thư mục là **cùng một trạng thái màn hình**, chỉ khác khổ máy —
dùng để thấy rõ bố cục đổi thế nào giữa điện thoại và iPad (dọc/ngang).

**Quan trọng:** đây là **bản mẫu điều hướng, số liệu minh họa** (theo đúng chữ trong
`Huong-dan.txt`): "Số dư, người chơi, quyền, liên kết và QR là dữ liệu minh họa. Máy tính,
nhập liệu, thay đổi cỡ chữ, đổi chủ đề và xác thực không xử lý dữ liệu thật." Việc của
Dev là dựng đúng **bố cục, màu sắc, cách trình bày và luồng chuyển màn hình**, rồi nối vào
dữ liệu/hàm thật đang có trong `app.js` — không sao chép số liệu mẫu (Minh Anh, Gia Huy,
phòng 728, v.v.) vào code.

## 2. Màu sắc & quy tắc hiển thị (trích nguyên văn `Huong-dan.txt`)

```
Nền #0A1019   Khối #131E2C   Nút phụ #1C293A   Viền #2A394B
Chữ #F6F8FB   Chữ phụ #A4B4C8   Vàng #F5C77D   Ngọc #58DBBB   Đỏ #FF938C
```

- Thanh vai trò màu **vàng** = máy này **được ghi sổ**; màu **ngọc** = máy này **chỉ xem**.
- Trong thanh tài sản: **vàng** = tiền mặt, **ngọc** = giá trị đất.
- Chấm cạnh tên và dấu trên bản đồ là **màu ghế** (per-player). Số trên dấu = số Hotel,
  chấm (không số) = đất chưa xây.
- Vùng chạm tối thiểu **44 × 44 px**, kể cả khi icon nhỏ hơn.
- Bản thiết kế này **chỉ có bản tối**. "Bản sáng do chủ dự án tinh chỉnh sau" — nghĩa là:
  làm bản tối theo đúng bộ màu trên trước; công tắc sáng/tối hiện có (`ui.js`/`#theme`,
  `[data-theme=dark]`) vẫn giữ, nhưng **không cần tự chế bản sáng mới** — tạm thời bản sáng
  có thể giữ gần với bộ màu sáng hiện tại của dự án cho đến khi chủ dự án duyệt thêm.

## 3. Quy tắc PHẢI giữ (không đổi khi reskin) — nhắc lại, trích `Huong-dan.txt`

> "Giữ `S`, `write`, `revoke`, `ok`, `newBook`, `rent`, `val`, `resale`, `total`, `land` và
> toàn bộ luồng đồng bộ hiện có. Thu hồi bằng dòng ngược. Khi kết nối gián đoạn, lấy trạng
> thái từ ứng dụng. Bàn tối đa 10 người hoạt động và 30 ghế tính cả người đã rời. Bàn thật,
> các ô di chuyển, xúc xắc và thẻ giấy vẫn được sử dụng. Kho 81 thẻ và 33 tài sản trên 54 ô
> giữ nguyên ở ứng dụng nguồn. Các SVG mô tả bố cục và trạng thái đại diện, không thay thế
> kho nội dung... Không thay đổi mã nguồn hay phòng đang chơi [logic]."

Cụ thể, **không đổi**: `data.js`, `firebase-config.js`, `firestore.rules`, mọi ảnh trong
`art/` và `cards/`, `board.webp`, font `Be` hiện có (1.ttf–5.ttf) — xem chi tiết đầy đủ ở
[`../CAU_TRUC_VA_YEU_CAU_GIAO_DIEN_MOI.md`](../CAU_TRUC_VA_YEU_CAU_GIAO_DIEN_MOI.md) (file
quét cấu trúc dự án, đọc trước khi code). File đó mô tả đúng mô hình dữ liệu `S`, các hàm
lõi, và từng tab/dialog hiện có — dùng làm bản đối chiếu "trước/sau" khi reskin.

**Lưu ý phát sinh từ bản thiết kế này** (khác nhẹ so với ghi chú trước, vì bản thiết kế
dùng mã phòng ví dụ "728" — 3 chữ số, PIN "•" 1 chữ số): khớp đúng với hệ thống mã phòng
3 số + PIN 1 số đang có trong `app.js` (`genCode`, `genPin`, `createRoom`, `startDlg`) —
không cần đổi độ dài mã.

## 4. Danh mục 103 trạng thái & màn hình tương ứng trong `app.js`

Bảng dưới là **suy đoán ánh xạ** từ tên file sang hàm/tab hiện có trong `app.js`, dựa trên
nhãn trong `Huong-dan.txt` và chữ đọc được trong SVG. Dev **phải mở từng SVG/`Prototype.html`
để xác nhận lại bố cục thật** trước khi code — bảng này chỉ để biết bắt đầu từ đâu, không
thay cho việc xem file gốc.

### Ngân hàng
| # | Tên file | Mô tả | Hàm/khu vực liên quan trong `app.js` |
|---|---|---|---|
|001|bank|Tiền · 4 người|`vTien()` — chế độ thẻ|
|002|list|Danh sách gọn|`vTien()` compact (`A.compact`)|
|003|dense|Bàn đủ 10 người|`vTien()` + `fitSeats()` ở mật độ cao — bản thiết kế dùng **bảng** (Ghế/Tiền mặt/Đất/Tổng) thay vì lưới thẻ khi đông người, khác cách làm hiện tại (co nhỏ thẻ dần theo `data-density`)|
|004|map|Bản đồ|`vMap()`|
|005|log|Sổ thu chi|`vSo()` — bản mới gộp nút "Sửa/Thu hồi" ngay trong từng dòng, có tab phụ "Giao dịch / Cả bàn"|
|006|room|Bàn chơi|`vBan()`|
|007|roles|Đổi góc nhìn|`#bk` (switch Ngân hàng/Người chơi) — bản mới có khối "Góc nhìn trên máy này" rõ ràng hơn|
|008|preview|Máy Ngân hàng xem thử|`role='player'` trong khi `mode='bank'`|

### Người chơi
|009|seat|Chọn ghế|`seatDlg()`|
|010|me|Của tôi|`vToi()`|
|011|all|Cả bàn|`vCa()`|
|012|pmap|Bản đồ chỉ xem|`vMap()` với `ro()===true`|
|013|plog|Sổ chỉ xem|`vSo()` với `ro()===true`|
|014|pdetail|Hồ sơ của tôi|có thể là `vToi()` mở rộng hoặc `whoDlg(me)` gọi từ tab Của tôi|
|015|pfiltered|Lịch sử cá nhân|`vSo()` lọc theo `fp=me`|
|016|prank|Xếp hạng cả bàn|`vSo()` tab "Tổng tài sản"|
|017|coverP|Ảnh bìa cá nhân|`editProfile()` khi `mode==='watch'` (lưu local)|
|018|claim|Nhận quyền bằng PIN|`claimDlg()`|
|019|wrong|PIN chưa đúng|`claimDlg()` — trạng thái lỗi|

### Tiền và sổ
|020|plus|Cộng nhanh|`stage(i,1)`|
|021|minus|Trừ nhanh|`stage(i,-1)`|
|022|transfer|Ngân hàng chuyển cả bàn|`transfer()` route `B→all`|
|023|collect|Cả bàn chuyển một người|`transfer()` route `all→1`|
|024|from|Chọn bên gửi|`<select id="from">` trong `transfer()`|
|025|to|Chọn bên nhận|`<select id="to">` trong `transfer()`|
|026|omit|Loại trừ người nhận|`.peers` trong `transfer()`|
|027|calc|Máy tính · Sửa dòng sổ|`#calc` (`route.manual`, `A.redo`)|
|028|pending|Giao dịch đang soạn|trạng thái `st{}` có khoản chưa ghi|
|029|done|Đã ghi · Hoàn tác|`toast(msg, e.i)` với nút Hoàn tác|
|030|error|Số dư không đủ|`ask('Không đủ tiền mặt', ...)`|
|031|filtered|Lọc theo người|`vSo()` + `#fp`|
|032|rank|Tổng tài sản|`vSo()` tab phải|
|033|revoke|Xác nhận thu hồi|`A.fix` → `ask('Thu hồi dòng...')`. **Lưu ý:** bản thiết kế đặt nút "Sửa/Thu hồi" ngay trong mỗi dòng sổ (xem `005-log`), không cần mở dialog trung gian trước khi hỏi xác nhận — cân nhắc áp dụng.|

### Tài sản
|034|profile|Hồ sơ người chơi|`whoDlg(i)`|
|035|addland|Thêm đất|`whoDlg()` khối "+ Thêm đất"|
|036|search|Tìm địa danh|`#findTile` trong `vMap()`|
|037|buy|Mua đất trống|`tileDlg(n)` khi `!o`|
|038|tile|Địa danh có chủ|`tileDlg(n)` khi có `o`, `T.k==='L'`|
|039|station|Ga tàu|`tileDlg(n)`, `T.k==='G'`|
|040|store|Cửa hàng|`tileDlg(n)`, `T.k==='S'`|
|041|rent|Thu tiền thuê|`chips('rent', others)` trong `tileDlg` — bản mới hiện kèm số dư hiện tại của từng người có thể trả|
|042|build|Xây Hotel|nút xây trong `tileDlg`|
|043|break|Phá Hotel|nút phá trong `tileDlg`|
|044|sell|Bán cho Ngân hàng|nút bán trong `tileDlg`|
|045|adjust|Điều chỉnh do thẻ|khối "Điều chỉnh do thẻ bài" (`A.free`)|
|046|move|Sang tên|khối "Sang tên" trong `tileDlg`|
|047–051|psearch/pbuy/ptile/pstation/pstore|Như trên nhưng `ro()===true` (không nút thao tác)| |

### Kho thẻ
|052–054|deck0/1/2|Tra thẻ theo bộ CH/KV/ĐM|`vThe()`/`deckDlg()`|
|055–057|card/refund/flight|Xem 1 thẻ cụ thể|`cardDlg(id)`|
|058–060|pick0/1/2|Thêm thẻ từ 1 bộ cụ thể|khối chọn thẻ trong `whoDlg()`|
|061|assign|Đổi người giữ|`chips` trong `cardDlg` (`A.hold`)|
|062|return|Thu hồi thẻ|`A.back`/`A.backp`|
|063|newcard|Thêm thẻ vào kho|`cedit(null)`|
|064|editcard|Sửa thẻ|`cedit(id)`|
|065|hide|Ẩn thẻ|`A.coff`|
|066–071|pdeck0/1/2, pcard/prefund/pflight|Như trên, `ro()===true`| |

### Quản lý bàn
|072|empty|Bàn trống|`act().length===0` ở `vTien()`|
|073|add|Thêm người chơi|`A.padd`|
|074|manage|Quản lý ghế|`vBan()` danh sách người trong bàn|
|075|cover|Tên và ảnh bìa|`editProfile()`|
|076|pass|Chuyển tài sản|`passDlg()`|
|077|passconfirm|Xác nhận chuyển|`passTo()`|
|078|remove|Chọn người rời bàn|`removeList()`|
|079|leave|Xác nhận rời bàn|`removePlayerDlg()`|
|080|rejoin|Vào lại bàn|`A.rejoin`|
|081|handoff|Đổi Ngân hàng|`handDlg()`|
|082|outsider|Ngân hàng ngoài bàn|`handDlg()` nhánh `w==='x'`|
|083|replace|Thay người tại ghế|`handDlg()` nhánh "chỉ giữ Ngân hàng"|
|084|restart|Tùy chọn chơi lại|`vBan()` khối `<details class="restart">`|
|085|again|Chơi lại với nhóm|`A.again`|
|086|new|Tạo bàn mới|`newDlg()`|

### Phòng và hiển thị
|087|local|Chơi trên máy|trạng thái chưa có `roomId` (`demo`/local)|
|088|create|Tạo phòng|`onlineDlg()`/`createRoom()`|
|089|join|Vào phòng|`startDlg()`|
|090|invite|Mời bằng QR và liên kết|`inviteDlg()`|
|091|lost|Mất kết nối|trạng thái `netErr` (banner `#demo`)|
|092|type|Cỡ chữ|`#sizes` popover|
|093|theme|Sáng và tối|`#theme`|
|094–095|typeP/themeP|Như trên, header phía người chơi| |

### Địa danh mở từ danh sách (ví dụ cụ thể, không phải màn hình riêng)
|096–103|city3/9/11/29 (+ "P")|Ví dụ `tileDlg` mở từ danh sách bản đồ cho Lào Cai/Nam Ninh/Viêng Chăn/Dubai, cả 2 vai|dùng để kiểm tra ảnh/kiểu chữ/khoảng cách khi nội dung dài hơn mẫu "Hà Nội"|

## 5. Những điểm khác biệt đáng chú ý so với giao diện hiện tại (cần làm theo bản mới)

Rút ra khi đọc text trong các SVG mẫu (đối chiếu `app.js`/`design.css` hiện tại):

1. **Thanh vai trò luôn hiện, rõ ràng** ngay dưới tiêu đề: ví dụ "Gia Huy · Được ghi sổ"
   (máy Ngân hàng) hoặc "Chỉ xem · NH Gia Huy" (máy người chơi) — đây chính là phần user
   yêu cầu "làm rõ hoạt động của ngân hàng và người chơi" ở lần trước. Thay cho `#bk` hiện
   tại (chữ nhỏ, công tắc 2 nút khó thấy ở màn hẹp).
2. **Bàn đông người (≥ 8–10)**: chuyển hẳn sang dạng **bảng** (cột Ghế/Tiền mặt/Đất/Tổng)
   thay vì co nhỏ dần thẻ như hiện tại — dễ đọc hơn khi nhiều người, đúng tinh thần "1 màn
   hình nắm được thông tin".
3. **Sổ thu chi**: nút "Sửa" và "Thu hồi" nằm ngay trong từng dòng (có nhãn trạng thái "Đã
   ghi sổ"), kèm 2 tab phụ "Giao dịch / Cả bàn" ở đầu danh sách.
4. **Hồ sơ "Của tôi"**: thứ tự hiển thị là Tổng tài sản trước, rồi Tiền mặt/Giá trị đất,
   rồi Thẻ đang giữ (có nút "Xem thẻ"), rồi "Tài sản của tôi" (có nút phụ "Bản đồ"), rồi
   "Giao dịch gần đây".
5. **Thu tiền thuê**: dialog chọn người trả hiện kèm luôn số dư hiện tại của từng người
   (để Ngân hàng biết ai đủ/không đủ tiền ngay khi chọn, không phải đợi báo lỗi sau).
6. **Bản đồ**: khối chú giải "Có chủ" liệt kê tên + màu từng người chơi cạnh số đếm "x/33
   ô có chủ", giúp đối chiếu nhanh màu trên bản đồ với tên thật.
7. Nút "Mời"/"Vào" ở góc phải header thay cho `#roomTools` hiện tại — cô đọng hơn; nút "PIN"
   xuất hiện trong header phía người chơi (đổi tên khỏi "Nhận quyền bằng PIN" dài dòng).

## 6. Việc cần làm

1. Mở `Tau-Xuyen-A-Prototype.html` bằng trình duyệt để xem đúng luồng chuyển màn hình và
   tương tác (quan trọng hơn đọc SVG tĩnh).
2. Đối chiếu từng nhóm màn hình ở mục 4 với file SVG tương ứng ở cả 3 khổ (`iPhone`,
   `iPad-Doc`, `iPad-Ngang`) để lấy đúng bố cục, khoảng cách, kiểu chữ, bo góc.
3. Viết lại `index.html`, `design.css`, `ui.js`, và phần render UI trong `app.js` (các hàm
   `v...`, `pcard`, `transfer`, các hàm mở dialog) theo đúng bộ màu và bố cục mới — **không
   đổi** các hàm/dữ liệu liệt kê ở mục 3.
4. Cài 5 font `Be Vietnam Pro` trong `Fonts/` nếu cần xem SVG đúng chữ khi chỉnh sửa bằng
   Illustrator/Figma — **không** đổi font của dự án (dự án dùng font `Be` tự host riêng,
   không phải `Be Vietnam Pro`); đây chỉ là font dùng để làm mockup, giữ nguyên font thật.
5. Áp dụng cho cả 2 vai (Ngân hàng/Người chơi) và đủ khổ máy đã liệt kê trong
   `tasks/005-giao-dien-dien-thoai-ipad.md` (375×812, 430×932, 820×1180, 1024×768) — có
   thể thêm khổ iPad ngang 1180×820 vì bản thiết kế có riêng cho khổ này.
6. Giữ nguyên toàn bộ hành vi/logic, chỉ đổi lớp trình bày. Sau khi xong, xoá/không commit
   bất kỳ file nào từ `Tau-Xuyen-A-SVG` vào repo.

## Dev log (Codex)

- Đối chiếu prototype và 103 trạng thái ở ba khổ SVG. Dựng thanh vai trò cố định, chuyển tiền dạng hộp thoại trên điện thoại và hai cột trên iPad ngang. Từ 8 người trở lên, danh sách chuyển sang bảng Ghế, Tiền mặt, Đất và Tổng.
- Sổ thu chi hiển thị trạng thái và thao tác trên từng dòng. Hồ sơ người chơi ưu tiên tổng tài sản. Bản đồ có chú giải theo màu ghế. Chọn người trả thuê hiển thị số dư và mở giao dịch đã điền sẵn.
- Hoàn thiện hai giao diện Sáng và Tối theo yêu cầu bổ sung. Lần đầu mở mặc định Tối. Trình duyệt ghi nhớ giao diện và cỡ chữ Lớn (18 px), Vừa (16 px) hoặc Nhỏ (14 px). Mức 20 px đã lưu chuyển sang Lớn.
- Giữ mã phòng 3 số, PIN 1 số, luồng Firebase, sổ và bộ ảnh/font hiện tại.
- Chrome đạt ở 375 × 812, 430 × 932, 820 × 1180, 1024 × 768 và 1180 × 820. WebKit đạt ở 375 × 812 và 820 × 1180. Đã thử hai vai, hai chủ đề, ba cỡ chữ, bàn 10 ghế, chuyển tiền, thu hồi, sửa dòng sổ, tìm đất, tra thẻ và chọn người trả thuê. `ok()` trả `true`.
- Firebase Auth và Firestore Emulator đạt với hai hồ sơ trình duyệt độc lập. Đã thử tạo phòng, mở QR và liên kết mời, nhớ ghế sau khi tải lại, vai trò chỉ xem và cập nhật số dư trực tiếp. Chưa kiểm thử trên thiết bị vật lý hoặc Firebase thật.

## QC (BA/QC — Claude Code)

**Đạt.**

- Xác nhận diff chỉ đụng đúng 4 file cho phép (`index.html`, `design.css`, `ui.js`, `app.js`); `data.js`, `firebase-config.js`, `firestore.rules`, mọi ảnh (`art/`, `cards/`, `board.webp`) và font giữ nguyên bit-for-bit. Không có file nào từ `Tau-Xuyen-A-SVG` bị commit vào repo.
- Soi toàn bộ diff `app.js`: xác nhận các hàm/dữ liệu lõi bắt buộc giữ (`write`, `revoke`, `ok`, `newBook`, `rent`, `val`, `resale`, `land`, `total`, `MAX=10`) không bị đổi dòng nào; toàn bộ luồng Firebase (`connect`, `send/flush`, `got`, `createRoom`, `claimDlg`, mã phòng 3 số/PIN 1 số) chỉ bị gọi lại từ lớp hiển thị mới, logic bên trong nguyên vẹn. `node --check app.js` và `node --check ui.js` đều qua, không lỗi cú pháp.
- Dựng server tĩnh cục bộ, kiểm thử tự động bằng Playwright (Chromium) ở 3 khổ máy chính: iPhone 390×844, iPad dọc 820×1180, iPad ngang 1180×820 — 0 lỗi console/page error ở cả 3 khổ. Đã thử: mở app, đổi cỡ chữ và giao diện sáng/tối qua hộp thoại mới, chuyển đủ 4 tab Ngân hàng (Tiền/Bản đồ/Sổ thu chi/Bàn chơi), mở hộp "Góc nhìn" từ thanh vai trò, thêm người chơi đến 10 người để kích hoạt bảng danh sách gọn (roster dạng bảng xuất hiện đúng từ 8 người trở lên như task yêu cầu), mở ô đất đã có chủ trên bản đồ, xem Sổ thu chi, bật thử giao diện Người chơi.
- Xác nhận bằng ảnh chụp màn hình: thanh vai trò "Ngân hàng · Tên · Được ghi sổ" luôn hiện rõ dưới tiêu đề đúng như bản thiết kế; màu vai trò đổi vàng (ghi sổ) ⇄ ngọc (chỉ xem/xem thử) đúng quy tắc trong `Huong-dan.txt`; bản đồ có chú giải màu theo tên người chơi; Sổ thu chi có nút Sửa/Thu hồi ngay trong từng dòng; ở khổ iPad ngang, danh sách 10 người + khối Chuyển tiền hiện đủ cạnh nhau không cần cuộn — đúng tinh thần "1 màn hình nắm được thông tin" chủ dự án yêu cầu.
- Góp ý không chặn: Dev đã bớt mức cỡ chữ "Rất lớn" (20px) xuống còn 3 mức 14/16/18px (có tự chuyển dữ liệu cũ 20px về 18px) — đây là thay đổi ngoài phạm vi task gốc (dev log ghi "theo yêu cầu bổ sung"); chủ dự án xác nhận lại nếu không chủ ý bỏ mức này.
- Chưa tự kiểm lại phần đồng bộ Firebase thật giữa nhiều thiết bị (Dev đã báo cáo kiểm bằng Firestore Emulator + 2 hồ sơ trình duyệt, đạt) — giữ nguyên lưu ý này, nên thử lại bằng phòng thật khi có dịp.
- Đã deploy lên GitHub Pages (nhánh `main`, link cố định): https://pake-dc.github.io/co-ty-phu-web-app/
