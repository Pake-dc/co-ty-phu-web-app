# Tàu Xuyên Á: sổ Ngân hàng — Quy ước làm việc

> Hướng dẫn kỹ thuật (chạy app, cấu trúc file, dữ liệu) đã chuyển sang [`HUONG_DAN_KY_THUAT.md`](HUONG_DAN_KY_THUAT.md). File này chỉ nói về vai trò và quy trình làm việc giữa người (chủ dự án) và 3 AI.

## Vai trò

| Ai | Vai trò | Việc chính |
| --- | --- | --- |
| **Google Gemini** | SA/PM | Viết **spec tổng thể** khi cần nâng cấp lớn hoặc quét/đánh giá lại toàn bộ dự án. Không tham gia vào việc hàng ngày. |
| **Claude Code** | BA/QC | Nhận yêu cầu trực tiếp từ chủ dự án, viết **task chi tiết** cho Dev. Sau khi Dev code xong, **review code + kiểm thử** trước khi duyệt. |
| **Codex** | Dev | Đọc task trong `tasks/`, viết code theo đúng task, báo lại khi xong để BA/QC kiểm tra. |

## Quy trình

1. **Chủ dự án** ghi yêu cầu (ý muốn sửa/thêm gì) — nói thẳng với Claude Code (BA/QC), không cần qua SA/PM.
2. **BA/QC (Claude Code)** phân tích yêu cầu, viết thành 1 file task trong thư mục [`tasks/`](tasks/), mô tả rõ: cần làm gì, phạm vi, tiêu chí hoàn thành.
3. **Dev (Codex)** đọc file task, code theo đúng mô tả, cập nhật trạng thái trong file task khi xong.
4. **BA/QC (Claude Code)** review code Dev viết + kiểm thử (chạy `ok()` trong Console, test tay trên trình duyệt...), ghi kết quả vào file task. Đạt thì duyệt, không đạt thì ghi rõ lỗi để Dev sửa lại.
5. **SA/PM (Gemini)** chỉ vào cuộc khi chủ dự án cần: nâng cấp lớn (đổi kiến trúc, thêm tính năng lớn) hoặc quét/đánh giá lại toàn bộ dự án. Khi đó Gemini viết spec tổng thể, Claude Code dựa vào đó tách thành các task nhỏ như quy trình trên.

## Thư mục `tasks/`

Mỗi task là 1 file Markdown trong `tasks/`, đặt tên kiểu `001-ten-ngan-gon.md` (số tăng dần theo thứ tự tạo). Trạng thái các task cũ vẫn giữ nguyên, không xóa, để làm lịch sử.

Nội dung 1 file task gồm:

- **Yêu cầu gốc** — chủ dự án muốn gì (ghi nguyên văn hoặc tóm tắt sát nghĩa).
- **Spec (BA/QC)** — phân tích chi tiết: cần sửa ở đâu, làm gì, trường hợp đặc biệt cần lưu ý, tiêu chí hoàn thành.
- **Dev log (Codex)** — Codex ghi lại đã làm gì, có vướng gì không.
- **QC (Claude Code)** — kết quả review/test: Đạt / Chưa đạt + lý do.
- **Trạng thái**: `Mới` → `Đang làm` → `Chờ QC` → `Xong` (hoặc `Trả lại` nếu QC không đạt).

Xem [`tasks/_mau.md`](tasks/_mau.md) để lấy mẫu.
