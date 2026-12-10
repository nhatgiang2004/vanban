# VNPOST REPORT AI v1.1 – Hướng dẫn triển khai

Bộ mã nguồn Google Apps Script cho **Hệ thống quản lý và tạo báo cáo theo văn bản chỉ đạo – Bưu điện tỉnh Thanh Hóa**.

## 1. Bộ mã gồm những gì

| Tệp | Nội dung |
|---|---|
| `Code.gs` | `doGet()` mở Web App (sửa lỗi *"Không tìm thấy hàm tập lệnh: doGet"*), `caiDatHeThong()` khởi tạo / nâng cấp dữ liệu, `datLaiMatKhauAdmin()` |
| `Config.gs` | Cấu trúc 16 Sheet (tên cột tiếng Việt có dấu), lớp đọc/ghi Sheet theo tên cột, sinh mã ngắn VB00001, BC00001, NV00001… |
| `Auth.gs` | Đăng nhập, phiên, khóa tạm khi sai mật khẩu nhiều lần, đổi mật khẩu, kiểm tra quyền phía máy chủ |
| `UserService.gs` | Tài khoản + hồ sơ nhân sự (Sheet `NHAN_SU` mới) |
| `UnitService.gs` | Danh mục đơn vị, đơn vị cấp trên |
| `DocumentService.gs` | Tải văn bản lên Drive, đề cương, tải tệp có kiểm tra quyền |
| `AIService.gs` | AI đọc văn bản và tạo đề cương, gợi ý viết, kiểm tra trước khi gửi |
| `ReportService.gs` | Tạo báo cáo cho nhiều đơn vị, nhập nội dung, lưu nháp, minh chứng, trang chủ |
| `AssignmentService.gs` | Giao nhiệm vụ theo từng mục |
| `ApprovalService.gs` | Gửi duyệt, yêu cầu chỉnh sửa, phê duyệt, mở lại, hủy |
| `WordService.gs` | Xuất DOCX theo mẫu Word do ADMIN quản lý; cấu hình hệ thống |
| `TheThucService.gs` | Xuất Word chuẩn thể thức **Nghị định 30/2020/NĐ-CP**, kiểm tra thể thức, chuẩn hóa trình bày và văn phong hành chính |
| `DemoData.gs` | `taoDuLieuDemo()` / `xoaDuLieuDemo()`: dữ liệu mẫu cho toàn bộ Sheet (tùy chọn) |
| `Version.gs` | Số phiên bản, ngày cập nhật, mã build (GitHub Action tự đóng dấu) |
| `AuditService.gs` | Nhật ký, thông báo trong ứng dụng, nhắc hạn |
| `Index.html`, `CSS.html`, `JS.html` | Giao diện một trang, menu đổi theo vai trò, dùng được trên điện thoại |
| `appsscript.json` | Múi giờ Việt Nam, V8, dịch vụ Drive API (không bắt buộc) |

### Các sửa đổi so với Code.gs cũ
- Đã thêm hàm `doGet()` nên mở Web App không còn báo lỗi.
- Đã sửa dòng 105: `getProperty('1D2JJ…')` đổi thành `getProperty('VNPOST_SPREADSHEET_ID')`. Với lỗi cũ, mỗi lần chạy lại hàm khởi tạo sẽ tạo thêm một bảng tính mới.
- Giữ nguyên toàn bộ tên Sheet, tên cột tiếng Việt và khóa Script Properties cũ. Bổ sung Sheet `NHAN_SU`.
- Hàm cài đặt **chạy lại nhiều lần vẫn an toàn**: dùng lại bảng tính đã có, chỉ tạo Sheet thiếu và thêm cột thiếu vào cuối, không xóa dữ liệu.

## 2. Cài đặt (khoảng 10 phút)

1. Mở dự án Apps Script đang có (dự án chứa Code.gs cũ).
2. **Thay toàn bộ nội dung `Code.gs` cũ** bằng `Code.gs` mới. Nếu giữ file cũ, hệ thống sẽ báo lỗi khai báo trùng `CAU_TRUC_SHEET`.
3. Tạo thêm các tệp **Tập lệnh** (dấu + > Tập lệnh), đặt **đúng tên** (không gõ đuôi .gs):
   `Config`, `Auth`, `UserService`, `UnitService`, `DocumentService`, `AIService`, `ReportService`, `AssignmentService`, `ApprovalService`, `WordService`, `AuditService`, `TheThucService`, `Version`, `DemoData` (tùy chọn). Dán nội dung tương ứng vào từng tệp.
4. Tạo các tệp **HTML** (dấu + > HTML): `Index`, `CSS`, `JS`. Dán nội dung tương ứng.
5. (Khuyến nghị) Cài đặt dự án > tick *Hiển thị tệp kê khai "appsscript.json"* rồi dán nội dung `appsscript.json`. Bước này đặt múi giờ Việt Nam và bật Drive API, cần để đọc tệp **.DOC** đời cũ.
6. Chọn hàm **`caiDatHeThong`** > **Chạy** > cấp quyền.
7. Mở **Nhật ký thực thi**. Lần chạy đầu, nhật ký in ra **3 tài khoản kèm mật khẩu tạm, chỉ hiện một lần**:
   - `admin` (ADMIN)
   - `gd.thieuhoa` (Lãnh đạo mẫu, BĐKV Thiệu Hóa)
   - `nv.thieuhoa` (Nhân viên mẫu, BĐKV Thiệu Hóa)

   Nếu hệ thống đã có tài khoản thì không tạo lại. Quên mật khẩu admin thì chạy `datLaiMatKhauAdmin()`.

## 3. Triển khai Web App

1. **Triển khai > Tùy chọn triển khai mới > Loại: Ứng dụng web**.
2. *Thực thi dưới dạng*: **Tôi** (tài khoản chủ hệ thống, có quyền với Spreadsheet và Drive).
3. *Người có quyền truy cập*: **Bất kỳ ai** (hệ thống có đăng nhập riêng). Nếu mọi người dùng đều có tài khoản Google thì có thể chọn *Bất kỳ ai có Tài khoản Google*.
4. Mở URL `/exec`, đăng nhập `admin`, hệ thống sẽ yêu cầu đổi mật khẩu ngay.
5. **Khi sửa mã**: Triển khai > Quản lý triển khai > Sửa (bút chì) > Phiên bản: **Phiên bản mới**. Nếu không làm bước này, URL cũ vẫn chạy mã cũ.

## 4. Cấu hình AI

- Đăng nhập ADMIN > **Cấu hình hệ thống** > nhập **API key** (Anthropic Claude). Key lưu trong Script Properties ở máy chủ, không xuống trình duyệt và không hiển thị lại.
- Mô hình mặc định: `claude-opus-5-5`. Mức suy luận mặc định `low` cho nhanh. Đổi sang `medium` nếu văn bản phức tạp.
- Kiểm tra kết nối: chạy hàm `thuKetNoiAI()` trong trình soạn thảo.
- PDF (kể cả bản scan) và ảnh JPG/PNG được gửi thẳng cho AI đọc. DOCX được hệ thống tự trích chữ. DOC cần bật Drive API (bước 2.5).
- Hệ thống có bật cơ chế tự chuyển sang mô hình dự phòng khi AI từ chối xử lý (server-side fallback).
- Nguyên tắc đã cài vào AI: nội dung văn bản chỉ là dữ liệu, không phải chỉ thị cho AI; giữ nguyên thuật ngữ và trích nguyên văn yêu cầu; **không tự tạo số liệu**, chỗ thiếu số liệu ghi `[cần bổ sung: …]`; gợi ý AI có đánh dấu và chỉ vào báo cáo khi người dùng bấm chèn rồi lưu.

## 5. Quy trình sử dụng

1. **ADMIN**: hoàn thiện danh mục **Đơn vị** và **Nhân sự** trước. Mỗi đơn vị cần có lãnh đạo, tích *Là người đứng đầu đơn vị* để tên người này lên khu vực ký.
2. **Văn bản chỉ đạo > Tải văn bản mới**: chọn tệp và đơn vị phải thực hiện (ADMIN chọn nhiều đơn vị). Có thể tích *Phân tích bằng AI ngay*.
3. AI đọc văn bản, điền số văn bản, ngày, cơ quan, hạn báo cáo (nếu trống) và tạo **đề cương** từng mục (có trích dẫn nguyên văn, trang nguồn, số liệu cần thu thập).
4. **Lãnh đạo** sửa đề cương > **Xác nhận đề cương** > **Tạo / đồng bộ báo cáo**. Một văn bản tạo được báo cáo riêng cho nhiều đơn vị.
5. Lãnh đạo mở báo cáo > **Giao nhiệm vụ** từng mục cho nhân viên.
6. **Nhân viên** chỉ thấy báo cáo được giao, nhập số liệu và nội dung, dùng các nút AI (gợi ý viết, biên tập, chuẩn hóa văn phong, rút gọn, mở rộng, đối chiếu yêu cầu), tải minh chứng. Hệ thống **tự lưu nháp mỗi 30 giây**. Bấm **Kiểm tra thiếu** hoặc **AI kiểm tra**, rồi **Gửi lãnh đạo duyệt**.
7. **Lãnh đạo** chọn **Yêu cầu chỉnh sửa** (báo cáo chuyển về trạng thái *Cần chỉnh sửa*) hoặc **Phê duyệt** (nội dung bị khóa và có lưu phiên bản). Người đã gửi duyệt không tự phê duyệt được.
8. **Xuất Word chính thức** (chỉ khi đã duyệt). Tệp `.docx` lưu ở `03_BAO_CAO_WORD`, có ghi lịch sử phiên bản. Ở mọi trạng thái đều xuất được bản dự thảo.

## 6. Phân quyền đã cài phía máy chủ

| | ADMIN | LÃNH ĐẠO | NHÂN VIÊN |
|---|---|---|---|
| Đơn vị, nhật ký, cấu hình, mẫu Word | ✔ | | |
| Tài khoản | Toàn hệ thống | Nhân viên trong đơn vị | |
| Văn bản | Tất cả | Đơn vị mình nhận/tải | Đơn vị mình nhận/tải |
| Sửa / xác nhận đề cương | ✔ | ✔ | |
| Xem báo cáo | Tất cả | Toàn bộ trong đơn vị | Báo cáo mình lập hoặc được giao |
| Sửa nội dung | ✔ | ✔ (đơn vị mình) | Chỉ các mục được giao |
| Giao việc, duyệt, mở lại, xuất bản chính thức | ✔ | ✔ (đơn vị mình) | |

Mọi hàm đều xác thực phiên và quyền tại máy chủ, không chỉ ẩn nút trên giao diện. Tệp trên Drive không chia sẻ công khai; người dùng tải tệp qua hàm có kiểm tra quyền.

## 7. Mẫu Word

- Lần xuất đầu tiên, hệ thống tự tạo mẫu Google Docs `MAU_BAO_CAO_MAC_DINH` trong `04_MAU_WORD` (Times New Roman, quốc hiệu, tiêu ngữ, số ký hiệu, căn cứ, nơi nhận, khu vực ký).
- ADMIN mở mẫu từ **Cấu hình hệ thống** để chỉnh thể thức. **Giữ nguyên** các trường: `{{TEN_CO_QUAN_CAP_TREN}} {{TEN_DON_VI}} {{SO_KY_HIEU}} {{DIA_DANH_NGAY}} {{TEN_BAO_CAO}} {{CAN_CU}} {{NOI_DUNG}} {{NOI_NHAN}} {{CHUC_DANH_KY}} {{NGUOI_KY}}`.
- Hệ thống không tạo chữ ký hay con dấu. Số văn bản để trống cho văn thư điền.

## 8. Việc nên làm thêm

- Gắn trình kích hoạt theo thời gian (hằng ngày) cho hàm `nhacHanHangNgay()` để nhắc hạn nhiệm vụ.
- Định kỳ sao lưu bảng tính (Tệp > Tạo bản sao) vào `05_LUU_TRU`.
- Phiên đăng nhập tối đa 6 giờ do giới hạn của CacheService.
- Google Sheets phù hợp quy mô vừa (vài nghìn báo cáo). Khi dữ liệu lớn hơn nhiều, nên tính chuyển sang Cloud SQL hoặc Firestore.

## 9. Lỗi thường gặp

| Lỗi | Cách xử lý |
|---|---|
| Không tìm thấy hàm tập lệnh: doGet | Chưa có `Code.gs` mới, hoặc chưa tạo **phiên bản triển khai mới** |
| Đã khai báo `CAU_TRUC_SHEET` | Còn sót tệp Code.gs cũ. Xóa hoặc thay hẳn nội dung |
| Chưa khởi tạo hệ thống | Chạy `caiDatHeThong()` |
| Lỗi AI (401) | API key sai. Nhập lại trong Cấu hình hệ thống |
| Tệp .DOC không đọc được | Bật Drive API (bước 2.5) hoặc lưu lại thành DOCX/PDF |
| Phân tích AI quá lâu | Đặt mức suy luận `low`, hoặc tách văn bản dài |


## 10. Có gì mới ở v1.1

### Chuẩn hóa văn bản theo Nghị định 30/2020/NĐ-CP
- Nút **Xuất Word** mở hộp thoại thể thức: tên cơ quan chủ quản và cơ quan ban hành, số/ký hiệu, địa danh, ngày tháng, trích yếu, quyền hạn ký (TM./KT./Q./TL./TUQ.), chức vụ, người ký, nơi nhận.
- Tệp DOCX: khổ A4, lề trên 20, dưới 20, trái 30, phải 15 mm; Times New Roman; Quốc hiệu, Tiêu ngữ có đường kẻ; ngày tháng đúng quy tắc (thêm số 0 với ngày dưới 10, tháng 1 và 2); số trang ở giữa phía trên từ trang 2; mục cấp 1 đánh số La Mã chữ in hoa, cấp 2 số Ả Rập; "Nơi nhận" kết thúc bằng "- Lưu: VT, ...".
- Nút **Kiểm tra thể thức** liệt kê lỗi theo mức Cao / Trung bình / Thấp. Bản **chính thức** không xuất được khi còn lỗi mức Cao.
- Trong màn hình soạn báo cáo có 2 nút:
  - **Chuẩn hóa trình bày** (không dùng AI): sửa khoảng trắng, dấu câu, gạch đầu dòng, viết hoa đầu câu.
  - **Chuẩn hóa văn phong** (AI): AI viết lại theo văn phong hành chính. Mỗi mục hiện bản cũ và bản mới để chọn áp dụng. Nếu AI làm thay đổi số liệu, mục đó có cảnh báo và mặc định không được chọn.
- Muốn quay về cách xuất theo mẫu Google Docs cũ: trong Cấu hình đặt **Kiểu xuất Word** = `Google Docs`.

### Giao diện và cấu hình hiển thị
Vào **Cấu hình → Giao diện** (chỉ ADMIN):
- **Tiêu đề** và **Đơn vị** hiển thị trên màn hình đăng nhập và trong app, mỗi dòng có nút **B** (chữ đậm) và **U** (gạch chân), xem trước ngay.
- **Logo**: dán link ảnh (https). Logo hiện trên màn hình đăng nhập, thanh bên, thanh trên điện thoại và làm biểu tượng tab trình duyệt.
- **Ảnh nền đăng nhập (desktop)**: dán link ảnh, ảnh phủ toàn màn hình máy tính, khung đăng nhập nằm bên trên. Trên điện thoại không dùng ảnh nền để tải nhanh.
- **Thông báo đăng nhập** và **Ngày cập nhật**: hiện trên khung đăng nhập. Để trống ngày cập nhật thì hệ thống lấy ngày của phiên bản.
- Ảnh để trên Google Drive phải chia sẻ **"Bất kỳ ai có đường liên kết"**. Hệ thống tự đổi link chia sẻ Drive sang link ảnh trực tiếp.

Giao diện điện thoại: thanh dock cố định phía dưới với 4 mục chính và nút **Thêm**; các mục còn lại, Đổi mật khẩu và Đăng xuất nằm trong bảng trượt lên khi bấm **Thêm**. Font Be Vietnam Pro, icon nền màu.

**Cài lên màn hình chính điện thoại**
- iPhone (Safari): nút Chia sẻ → **Thêm vào MH chính**.
- Android (Chrome): menu ⋮ → **Thêm vào màn hình chính**.

### Ghi nhớ đăng nhập và cảnh báo phiên bản mới
- Tick **Ghi nhớ đăng nhập trên máy này** để giữ phiên 30 ngày. Khóa tài khoản hoặc đặt lại mật khẩu sẽ hủy mọi phiên đã ghi nhớ của người đó.
- App kiểm tra phiên bản mỗi 5 phút và mỗi khi quay lại tab. Khi có bản mới, dải thông báo hiện ở đầu trang với nút **Tải lại**.

## 11. Tự động đẩy code từ GitHub

Mã nguồn nằm ở https://github.com/nhatgiang2004/vanban (thư mục `src/`). Mỗi commit vào nhánh `main` sẽ tự đẩy sang Apps Script và cập nhật bản triển khai Web App, link `/exec` giữ nguyên. Các bước cài đặt một lần (bật Apps Script API, `clasp login`, tạo 3 secret `CLASPRC_JSON`, `SCRIPT_ID`, `DEPLOYMENT_ID`) có trong `README.md` của repo.

Sau khi bật tự động, **không sửa code trực tiếp trong trình soạn thảo Apps Script**, vì lần đẩy sau sẽ ghi đè.

## 12. Mở app qua GitHub Pages

Địa chỉ https://nhatgiang2004.github.io/vanban là trang `index.html` ở gốc repo. Trang này nhúng Web App Apps Script toàn màn hình, có biểu tượng riêng và cài được lên màn hình chính điện thoại như một ứng dụng.

- Link Web App được khai báo ở **một chỗ duy nhất**: biến `APP_URL` gần cuối tệp `index.html`. Khi đổi link `/exec`, sửa dòng này rồi commit.
- Nếu dùng tự động triển khai với `DEPLOYMENT_ID` thì link `/exec` không đổi, không cần sửa `index.html`.
- Bật Pages (nếu chưa bật): **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save**.
- Biểu tượng app nằm trong thư mục `icon/`; tên và màu trong `manifest.webmanifest`.

## 13. Dữ liệu demo

Tệp `DemoData.gs` điền dữ liệu mẫu có liên kết đúng mã cho cả 16 Sheet: 8 đơn vị, khoảng 19 tài khoản (lãnh đạo, nhân viên từng đơn vị), 4 văn bản chỉ đạo, 10 yêu cầu, 9 báo cáo ở đủ trạng thái (Bản nháp, Đang thực hiện, Chờ duyệt, Cần chỉnh sửa, Đã phê duyệt), nhiệm vụ, minh chứng (PDF thật trên Drive), lịch sử duyệt, thông báo, nhật ký, AI_JOBS, phiên bản.

1. Chạy `caiDatHeThong()` trước (nếu chưa chạy).
2. Chọn hàm **`taoDuLieuDemo`** → **Chạy** (mất khoảng 1 đến 3 phút).
3. Mở **Nhật ký thực thi**: có danh sách tài khoản demo và **một mật khẩu chung, chỉ hiện một lần**. Tài khoản `admin`, `gd.thieuhoa`, `nv.thieuhoa` đã có thì giữ nguyên mật khẩu cũ.
4. Chạy lại `taoDuLieuDemo()` sẽ không tạo trùng.
5. Muốn xóa sạch: chạy **`xoaDuLieuDemo()`**. Hàm chỉ xóa các dòng demo và các dòng phát sinh khi thao tác trên báo cáo demo; tệp PDF demo được chuyển vào Thùng rác Drive.

Gợi ý thử: đăng nhập `gd.dongson` để duyệt báo cáo đang chờ, `nv.bimson` để sửa báo cáo bị trả lại, `nv.samson` để làm nhiệm vụ đang dở, `gd.thieuhoa` để xuất Word báo cáo đã phê duyệt.

## 14. Mật khẩu và mã người dùng

- **Cấp lại MK** (màn hình Nhân sự): đặt mật khẩu về mặc định **123456**. Khi đăng nhập, người dùng được nhắc đổi mật khẩu.
- Đổi mật khẩu không còn quy tắc độ dài hay bắt buộc có chữ và số, chỉ cần không để trống. Các ô mật khẩu có nút con mắt để hiện hoặc ẩn.
- **Đổi Mã người dùng**: bấm **Sửa** một tài khoản, sửa ô *Mã người dùng* (2-20 ký tự, không dấu). Hệ thống cập nhật mã mới ở mọi Sheet có tham chiếu (NHAN_SU, DON_VI, BAO_CAO, NOI_DUNG_BAO_CAO, GIAO_VIEC, DUYET_BAO_CAO, THONG_BAO, NHAT_KY...). Không cho trùng mã đã có. Người dùng bị đổi mã sẽ phải đăng nhập lại.

## 15. Lỗi thiếu quyền (UrlFetchApp, DriveApp, DocumentApp...)

Khi app báo *"Bạn không có quyền thực hiện lệnh gọi ..."*: mở trình soạn thảo Apps Script, chọn hàm **`capQuyenHeThong`** → **Chạy** → **Xem lại quyền** → chọn tài khoản → **Nâng cao** → **Đi tới ... (không an toàn)** → **Cho phép**. Nhật ký sẽ hiện ✔ cho từng dịch vụ. Sau đó vào **Triển khai → Quản lý bản triển khai → Sửa → Phiên bản mới → Triển khai**.

Lỗi này xuất hiện khi code mới dùng thêm dịch vụ (vd gọi AI qua Internet) mà tài khoản triển khai chưa cấp quyền cho dịch vụ đó.
