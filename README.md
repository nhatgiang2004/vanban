# VNPOST REPORT AI

Hệ thống quản lý văn bản chỉ đạo và lập báo cáo bằng AI cho Bưu điện tỉnh Thanh Hóa, chạy trên Google Apps Script (Web App) với dữ liệu lưu trong Google Sheets và Google Drive.

- Mã nguồn Apps Script nằm trong thư mục `src/`.
- Hướng dẫn cài đặt và sử dụng chi tiết: [HUONG_DAN_TRIEN_KHAI.md](HUONG_DAN_TRIEN_KHAI.md).

## Tự động triển khai (mỗi lần sửa code)

Mỗi khi có commit vào nhánh `main` làm thay đổi thư mục `src/`, GitHub Action `.github/workflows/deploy.yml` sẽ:

1. Đóng dấu phiên bản (mã commit và ngày) vào `src/Version.gs`.
2. Dùng `clasp push` đẩy toàn bộ mã lên dự án Apps Script.
3. Cập nhật bản triển khai Web App hiện có, nên link `/exec` giữ nguyên.
4. Người dùng đang mở app sẽ thấy dải thông báo "Đã có phiên bản mới" và bấm **Tải lại**.

### Cài đặt một lần

1. Bật Google Apps Script API tại https://script.google.com/home/usersettings (chuyển sang **On**).
2. Trên máy tính có Node.js, chạy:
   ```
   npm install -g @google/clasp@2.4.2
   clasp login
   ```
   Lệnh này tạo tệp `~/.clasprc.json` (Windows: `C:\Users\<tên>\.clasprc.json`). **Không commit tệp này.**
3. Lấy các giá trị sau:
   - `SCRIPT_ID`: trong Apps Script, vào **Cài đặt dự án** → **Mã tập lệnh**.
   - `DEPLOYMENT_ID`: vào **Triển khai** → **Quản lý các bản triển khai** → chọn bản Web App → sao chép **Mã triển khai** (bắt đầu bằng `AKfy...`).
4. Trong GitHub repo, vào **Settings → Secrets and variables → Actions → New repository secret** và tạo 3 secret:
   | Tên | Giá trị |
   |---|---|
   | `CLASPRC_JSON` | Toàn bộ nội dung tệp `.clasprc.json` |
   | `SCRIPT_ID` | Mã tập lệnh |
   | `DEPLOYMENT_ID` | Mã triển khai Web App |
5. Vào tab **Actions** → **Deploy Apps Script** → **Run workflow** để chạy thử lần đầu.

> Lưu ý: `clasp push` ghi đè toàn bộ mã trong dự án Apps Script bằng mã trong `src/`. Từ nay hãy sửa code trên GitHub (hoặc sửa local rồi push), không sửa trực tiếp trong trình soạn thảo Apps Script, nếu không thay đổi sẽ bị ghi đè ở lần đẩy sau.

## Mở app qua GitHub Pages

Địa chỉ https://nhatgiang2004.github.io/vanban là trang `index.html` ở gốc repo. Trang này nhúng Web App Apps Script toàn màn hình, có biểu tượng riêng và cài được lên màn hình chính điện thoại như một ứng dụng.

- Link Web App được khai báo ở **một chỗ duy nhất**: biến `APP_URL` gần cuối tệp `index.html`. Khi đổi link `/exec`, sửa dòng này rồi commit.
- Nếu dùng tự động triển khai với `DEPLOYMENT_ID` thì link `/exec` không đổi, không cần sửa `index.html`.
- Bật Pages (nếu chưa bật): **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save**.
- Biểu tượng app nằm trong thư mục `icon/`; tên và màu trong `manifest.webmanifest`.
