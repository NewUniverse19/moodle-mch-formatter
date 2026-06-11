# Công cụ căn chỉnh đáp án MCH Moodle

Ứng dụng web chạy hoàn toàn trên trình duyệt (Single Page Application) giúp xử lý, chuẩn hóa khoảng trắng và căn chỉnh định dạng các câu hỏi trắc nghiệm hàng ngang (**MCH**) trong source code HTML của Moodle Quiz/Cloze.

---

## 🌟 Tính năng chính

1. **Nhận diện tự động**: Tự động phát hiện các biểu thức Cloze dạng MCH hoặc MULTICHOICE_H (ví dụ: `{1:MCH:...}`, `{:MCH:...}`, `{2:MULTICHOICE_H:...}`).
2. **Chuẩn hóa khoảng trắng**: Loại bỏ toàn bộ khoảng trắng thừa do căn lề thủ công giữa các phương án, nhưng giữ nguyên các khoảng trắng hợp lệ trong các cụm từ (ví dụ: `living room`, `country house`, `New York`).
3. **Bọc class chuẩn CSS**:
   - Bọc biểu thức MCH bằng thẻ `<span class="gre-mch-options">...</span>`.
   - Chuyển đổi thẻ `<p>` chứa câu hỏi tương ứng thành `<div class="gre-mch-block">...</div>`.
4. **Sửa lỗi HTML thông minh**: Tự động sửa chữa các thẻ HTML đóng/mở bị chồng chéo ở phần số thứ tự câu hỏi và phương án A (lỗi thường gặp do trình soạn thảo TinyMCE của Moodle).
5. **Tiện ích đi kèm**: Đếm thống kê số lượng câu, cảnh báo nếu không có MCH, copy một chạm, xuất file `.html` hoặc `.txt`, nhập sẵn mẫu kiểm thử nhanh.

---

## 🚀 Hướng dẫn sử dụng nhanh

### Bước 1: Mở ứng dụng
- Tải thư mục chứa mã nguồn về máy tính.
- Kích đúp vào file `index.html` để chạy ứng dụng trực tiếp trên bất kỳ trình duyệt nào (Chrome, Edge, Firefox, Safari) mà không cần cài đặt backend hay chạy server.

### Bước 2: Nhập và chuyển đổi
1. Chuyển trình soạn thảo câu hỏi trên Moodle sang chế độ mã nguồn HTML (nhấp vào icon `</>` hoặc `<HTML>` trên thanh công cụ soạn thảo).
2. Sao chép toàn bộ mã nguồn HTML của câu hỏi Cloze/Quiz đó và dán vào ô **HTML Nguồn** của công cụ.
3. Nhấp vào nút **Chuyển đổi MCH**.
4. Xem kết quả thống kê số câu được xử lý ở bảng thống kê bên dưới.

### Bước 3: Sao chép kết quả vào Moodle
1. Nhấp nút **Copy HTML** trên công cụ để sao chép kết quả đã xử lý.
2. Quay lại trình soạn thảo Moodle (vẫn ở chế độ mã nguồn HTML), xóa mã cũ đi và dán mã mới vừa copy vào.
3. Lưu câu hỏi lại.

---

## 🎨 Cấu hình Custom CSS trong Moodle

Công cụ này chỉ xử lý mã nguồn HTML và gắn các thẻ class (`.gre-mch-block` và `.gre-mch-options`). Để hiển thị căn đều 4 đáp án theo hàng ngang thực tế, bạn cần thêm đoạn Custom CSS sau vào cấu hình giao diện (Theme CSS) hoặc Custom CSS của khóa học trên Moodle của bạn:

```css
.gre-mch-block {
  margin: 8px 0 14px 0;
}

/* 
💡 GỢI Ý ĐỂ TRÁNH DÒNG TRỐNG: 
Đổi từ "display: block" thành "display: inline-block" 
để ngăn cách đề bài và đáp án vừa khít (chỉ cách đúng 1 dấu xuống dòng do thẻ <br> quyết định).
*/
.gre-mch-options {
  display: inline-block; /* Thay vì display: block */
  width: 100%;
  margin-top: 5px;
}

/* Ép phần đáp án MCH thành 4 cột đều nhau */
.gre-mch-options .answer,
.gre-mch-options .ablock,
.gre-mch-options span.answer,
.gre-mch-options div.answer {
  display: grid !important;
  grid-template-columns: repeat(4, minmax(120px, 1fr));
  column-gap: 24px;
  row-gap: 8px;
  align-items: center;
  width: 100%;
}

/* Giữ từng đáp án trên một dòng */
.gre-mch-options label,
.gre-mch-options .r0,
.gre-mch-options .r1,
.gre-mch-options .form-check,
.gre-mch-options .answer > span,
.gre-mch-options .answer > label {
  margin: 0 !important;
  padding: 0 !important;
  white-space: nowrap;
}

/* QUAN TRỌNG: không dùng inline-flex cho label, tránh tách chữ c-a-r */
.gre-mch-options label {
  display: inline !important;
  gap: 0 !important;
}

/* Căn radio button với chữ */
.gre-mch-options input[type="radio"] {
  margin-right: 5px;
  vertical-align: middle;
}

/* Tablet */
@media (max-width: 768px) {
  .gre-mch-options .answer,
  .gre-mch-options .ablock,
  .gre-mch-options span.answer,
  .gre-mch-options div.answer {
    grid-template-columns: repeat(2, minmax(130px, 1fr));
  }
}

/* Mobile nhỏ */
@media (max-width: 420px) {
  .gre-mch-options .answer,
  .gre-mch-options .ablock,
  .gre-mch-options span.answer,
  .gre-mch-options div.answer {
    grid-template-columns: 1fr;
  }
}
```

---

## ⚠️ Lưu ý quan trọng

1. **Dọn sạch Cache (Purge caches)**:
   Sau khi bạn thêm hoặc sửa đổi CSS trong phần Custom CSS của Moodle, giao diện có thể chưa cập nhật ngay do trình duyệt hoặc server lưu cache. Bạn cần vào:
   `Site administration` -> `Development` -> `Purge caches` -> Chọn **Purge all caches** để CSS mới bắt đầu có hiệu lực hiển thị.

2. **Cảnh báo trình soạn thảo TinyMCE tự xuống dòng**:
   Tránh chỉnh sửa trực tiếp câu hỏi ở chế độ WYSIWYG thông thường sau khi đã dán biểu thức Cloze. Trình soạn thảo Moodle (như TinyMCE hoặc Atto) có thói quen tự động chèn thêm các thẻ `<br>` hoặc `<p>` vào bên trong dấu ngoặc nhọn `{...}` khi bạn nhấn Enter hoặc định dạng chữ. Điều này sẽ làm hỏng cú pháp Cloze và gây ra lỗi câu hỏi trên Moodle. Hãy luôn làm việc ở chế độ xem mã nguồn HTML `</>` khi điều chỉnh cấu trúc này.

---

## 🧪 Dữ liệu kiểm thử mẫu (Test Sample)

Bạn có thể dán đoạn mã sau vào ô đầu vào để kiểm tra tính năng hoạt động:

```html
<p><strong>1. {1:MCH:~A. </strong>c<strong>a</strong>r          <strong>~B.</strong> d<strong>a</strong>rk          <strong>~C.</strong> sm<strong>a</strong>rt          <strong>~=D.</strong> c<strong>a</strong>lculator}</p>
<p><strong>2.</strong> Mai and her mother are cooking rice and fish for dinner. They are in the ______.<br>{:MCH:~<strong>A.</strong> bedroom          ~<strong>B.</strong> bathroom          ~=<strong>C.</strong> kitchen          ~<strong>D.</strong> hall}</p>
<p><strong>3.</strong> This is a vertical question and must not be changed.<br>{:MCV:~A. One<br>~=B. Two<br>~C. Three}</p>
```

**Kết quả mong đợi:**
- Câu 1 và Câu 2 được bọc trong `<div class="gre-mch-block">` và `<span class="gre-mch-options">` kèm theo chuẩn hóa khoảng trắng thừa.
- Câu 3 (dạng MCV) được giữ nguyên hoàn toàn không thay đổi.
