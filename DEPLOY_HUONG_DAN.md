# HƯỚNG DẪN CÀI ĐẶT, KẾT NỐI SUPABASE VÀ DEPLOY CLOUDFLARE PAGES
## SỔ GIAO BAN ĐIỆN TỬ - KHOA KIỂM SOÁT NHIỄM KHUẨN (KSNK)

---

### PHẦN 1: CHẠY THỬ NGHIỆM TRÊN MÁY TÍNH (LOCAL)

Hệ thống đã được thiết kế sẵn cơ chế **Local Database (Zustand + LocalStorage)** kèm sẵn dữ liệu thực tế của Tuần 45, 46 và Tổ Nhà Sạch. Bạn có thể mở lên dùng ngay bằng 1 trong 2 cách:

* **Cách 1 (Nhanh nhất):** Nhấp đúp chuột vào tệp `KHOI-DONG.bat` trong thư mục dự án. Máy chủ sẽ tự động chạy và bật ngay tab trình duyệt.
* **Cách 2 (Bằng lệnh):**
  ```powershell
  npm run dev
  ```

* Mở trình duyệt truy cập: `http://localhost:4001`
* Mật mã chung mở khóa khoa: `bvtb@40011`

---

### PHẦN 2: THIẾT LẬP SUPABASE (DATABASE & REALTIME CLOUD)

Nếu khoa muốn lưu trữ dữ liệu đồng bộ giữa nhiều máy tính khác nhau và xem trên máy chiếu thời gian thực:

1. **Tạo Project Supabase:**
   * Truy cập [https://supabase.com](https://supabase.com) (Đăng ký tài khoản miễn phí).
   * Bấm **New Project**, đặt tên (VD: `giao-ban-ksnk`), chọn Database Password và chọn khu vực (Region: Singapore để tốc độ nhanh nhất).

2. **Chạy Script tạo bảng dữ liệu:**
   * Trong giao diện Supabase, bấm vào mục **SQL Editor** ở thanh menu bên trái.
   * Mở tệp `supabase/schema.sql` trong mã nguồn của bạn, copy toàn bộ nội dung và dán vào ô SQL Editor.
   * Bấm **Run** để khởi tạo bảng `giao_ban_sessions` và `preset_signatures`.

3. **Lấy API Keys:**
   * Vào **Project Settings** $\rightarrow$ **API**.
   * Copy `Project URL` và `Project API anon public key`.
   * Tạo tệp `.env` tại thư mục gốc dự án và dán vào:
     ```env
     VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
     VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
     ```

---

### PHẦN 3: TRIỂN KHAI LÊN WEB QUA CLOUDFLARE PAGES (MIỄN PHÍ 100%)

Cloudflare Pages là giải pháp hosting tĩnh tối ưu nhất tại Việt Nam (băng thông không giới hạn, CDN phủ khắp cả nước, chứng chỉ SSL HTTPS tự động):

#### Cách 1: Deploy trực tiếp qua GitHub (Khuyên dùng)
1. Đẩy toàn bộ mã nguồn lên một kho lưu trữ GitHub của bạn.
2. Đăng nhập [https://dash.cloudflare.com](https://dash.cloudflare.com), vào mục **Workers & Pages** $\rightarrow$ **Create Application** $\rightarrow$ **Pages** $\rightarrow$ **Connect to Git**.
3. Chọn repo GitHub của bạn và cấu hình thông số Build:
   * **Framework preset:** `Vite`
   * **Build command:** `npm run build`
   * **Build output directory:** `dist`
   * **Environment variables:**
     * `NODE_VERSION`: `20` (hoặc `22`)
     * `VITE_SUPABASE_URL`: *(Điền URL Supabase của bạn)*
     * `VITE_SUPABASE_ANON_KEY`: *(Điền Anon key Supabase của bạn)*
4. Bấm **Save and Deploy**. Sau 1-2 phút, bạn sẽ có một đường link web chính thức (VD: `https://giao-ban-ksnk.pages.dev`) để chia sẻ cho các bác sĩ và điều dưỡng trong khoa sử dụng!

> [!NOTE]
> Dự án đã cấu hình sẵn tệp `public/_redirects` với nội dung `/* /index.html 200`. Tệp này tự động được đóng gói vào thư mục `dist/` khi build, đảm bảo khi người dùng tải lại trang bất kỳ (`F5`) trên Cloudflare Pages sẽ không bao giờ bị lỗi 404!

---

### PHẦN 4: HƯỚNG DẪN SỬ DỤNG DÀNH CHO NHÂN VIÊN KHOA KSNK

1. **Đăng nhập:** Nhập mật mã khoa `bvtb@40011` một lần duy nhất, trình duyệt sẽ tự ghi nhớ.
2. **Nhập liệu trước giao ban:**
   * Các tổ (*Giám sát, Khử khuẩn, Đồ vải, Rác thải*) có thể mở phiên giao ban tuần trên máy tính hoặc tablet của mình, bấm vào thanh cuộn nhanh trên đầu để nhảy đến đúng tổ của mình nhập số liệu.
   * Tỷ lệ % vệ sinh tay và phòng mổ sẽ **tự động tính toán**, không cần nhân viên tính tay.
   * Nhập xong chỉ cần bấm **Lưu nháp** hoặc **Lưu & Hoàn thành**.
3. **Ký duyệt trong buổi họp:**
   * Trưởng khoa / Phó khoa có thể chọn ngay **chữ ký mẫu lưu sẵn** (1-click), vẽ tay trực tiếp bằng chuột/cảm ứng, hoặc tải ảnh chữ ký lên.
4. **In biên bản A4:**
   * Bấm nút **"Xem bản in A4"** $\rightarrow$ Bấm **"In biên bản (Ctrl + P)"** để in ra máy in hoặc lưu thành tệp PDF lưu trữ hồ sơ kiểm tra chất lượng bệnh viện.
