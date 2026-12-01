# Quy Tắc Thiết Kế Giao Diện (Mobile-First & Tối Giản)

Tài liệu này quy định các nguyên tắc bắt buộc khi xây dựng hoặc chỉnh sửa giao diện cho hệ thống **Giao Ban Khoa KSNK**. Mọi tính năng mới phải ưu tiên trải nghiệm **nhập liệu trên điện thoại** trước, sau đó mới mở rộng lên máy tính bảng và màn hình desktop.

---

## 1. Nguyên Tắc Cốt Lõi: Tối Giản & Thực Dụng
- **Không viết mô tả/hướng dẫn thừa:** Bỏ qua các đoạn văn bản giải thích quy trình, lưu ý phân quyền hay hướng dẫn sử dụng dài dòng trên UI. Nhân viên đã được tập huấn; giao diện chỉ cần **Tiêu đề ngắn + Trạng thái + Nút hành động**.
- **Không lặp lại nút chức năng:** Một hành động (ví dụ: *Mở Khóa Lãnh Đạo*) chỉ xuất hiện **1 lần** ở vị trí cố định (Header), không lặp lại ở Banner hay thân trang.
- **Không đặt thành phần trang trí vô nghĩa:** Mọi badge, pill hoặc link trên Header/Toolbar đều phải có tác dụng điều hướng hoặc lọc dữ liệu thực tế.

---

## 2. Quy Tắc Responsive & Chống Tràn Ngang (Mobile `360px–430px`)
- **Tuyệt đối không tràn ngang (`overflow-x`):** Mọi màn hình phải hiển thị vừa vặn từ chiều rộng `360px` trở lên.
- **Thanh Header (`ExecutiveHeader` & Toolbar):**
  - Khối tiêu đề/logo bên trái luôn dùng `min-w-0` và `truncate` cho text dài; **không** dùng `shrink-0` cho cả cụm text.
  - Khối nút hành động bên phải dùng `shrink-0` để không bị bóp méo hoặc đẩy ra ngoài màn hình.
  - Với nút có nhãn dài (ví dụ: *Mở Khóa Lãnh Đạo*), dùng nhãn rút gọn trên mobile (`sm:hidden`) và nhãn đầy đủ từ `sm:` trở lên (`hidden sm:inline`), hoặc chỉ dùng icon + tooltip khi không gian hẹp.
- **Bố cục lưới & khoảng cách:**
  - Dùng khoảng cách gọn trên mobile, thoáng hơn trên desktop: `p-3 sm:p-6`, `py-4 sm:py-8`, `gap-4 sm:gap-6`.
  - Danh sách/Card mặc định 1 cột trên mobile, chia 2 cột từ `md:grid-cols-2` trở lên.

---

## 3. Quy Tắc Chạm & Nhập Liệu Trên Điện Thoại (Touch-Friendly Forms)
- **Kích thước vùng chạm (Touch Target):**
  - Mọi nút bấm chính, ô chọn, tab chuyển đổi trên mobile phải có chiều cao tối thiểu **`44px`** (`min-h-[44px]` hoặc `h-11 sm:h-9`).
  - Khoảng cách giữa 2 nút bấm cạnh nhau tối thiểu `8px` (`gap-2`) để tránh bấm nhầm.
- **Ô nhập liệu (`Input`, `Textarea`, `Select`):**
  - Cỡ chữ tối thiểu **`16px`** (`text-base sm:text-sm`) trên mobile để trình duyệt iOS/Android không tự động zoom màn hình khi focus vào ô nhập.
  - Với ô nhập **số lượng / chỉ số**, luôn khai báo `inputMode='numeric'` (hoặc `decimal`) để điện thoại tự bật bàn phím số.
  - Ưu tiên nhãn (`Label`) đặt phía trên ô nhập, không đặt ngang hàng gây chật chội trên màn hình hẹp.
- **Bảng dữ liệu (`Table`):**
  - Không ép bảng nhiều cột lên màn hình điện thoại.
  - Trên mobile (`< md`), chuyển sang hiển thị dạng **Card danh sách** (mỗi dòng là 1 thẻ gọn) hoặc bọc trong `overflow-x-auto` có cột đầu tiên cố định nếu bắt buộc phải xem dạng bảng.

---

## 4. Thanh Điều Hướng & Hành Động Chính Khi Cuộn
- **Hành động lưu/gửi biểu mẫu dài:** Với các form nhập liệu nhiều mục (như form các Tổ chuyên môn), nút **"Lưu nháp"** / **"Hoàn tất"** nên dễ tiếp cận ở cuối form hoặc ghim cố định ở cạnh dưới màn hình trên mobile (`sticky bottom-0`) kèm `pb-safe` để thao tác bằng một tay thuận tiện.
- **Dialog / Modal / Drawer:** Trên màn hình nhỏ, ưu tiên chiếm gần hết chiều rộng (`w-[calc(100vw-2rem)]`) và cho phép cuộn nội dung bên trong (`max-h-[85vh] overflow-y-auto`).

---

## 5. Checklist Nhanh Trước Khi Hoàn Thành Tính Năng Mới
- [ ] Đã kiểm tra giao diện ở chiều rộng `375px` (iPhone) và `360px` (Android) chưa?
- [ ] Có bị tràn ngang hoặc mất nút ở góc phải Header không?
- [ ] Các nút bấm chính trên mobile có cao $\ge 44\text{px}$ và dễ bấm bằng ngón cái không?
- [ ] Ô nhập số đã có `inputMode='numeric'` và `text-base sm:text-sm` chưa?
- [ ] Đã xóa hết các dòng mô tả hướng dẫn thừa chưa?
