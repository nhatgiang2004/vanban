/**
 * VNPOST REPORT AI v1.0 - Config.gs
 * Cấu hình chung, cấu trúc Sheet (tên cột tiếng Việt có dấu) và lớp truy cập dữ liệu.
 * Mọi thao tác đọc/ghi Sheet đều theo TÊN CỘT, không theo số thứ tự cột hay số dòng.
 */

const CAU_HINH_KHOI_TAO = {
  TEN_HE_THONG: 'VNPOST REPORT AI',
  TEN_DAY_DU: 'HỆ THỐNG QUẢN LÝ VÀ TẠO BÁO CÁO THEO VĂN BẢN CHỈ ĐẠO',
  TEN_CO_QUAN: 'BƯU ĐIỆN TỈNH THANH HÓA',
  TEN_CO_QUAN_CAP_TREN: 'TỔNG CÔNG TY BƯU ĐIỆN VIỆT NAM',
  DIA_DANH: 'Thanh Hóa',
  TEN_THU_MUC_GOC: 'VNPOST_REPORT_AI',
  TEN_TEP_DU_LIEU: 'VNPOST REPORT AI - DU LIEU TRUNG TAM',
  MAU_TIEU_DE: '#0B4A87',
  MAU_CHU_TIEU_DE: '#FFFFFF',
  PHIEN_BAN: '1.0'
};

/** Tên Script Properties (giữ nguyên như Code.gs khởi tạo cũ) */
const KHOA = {
  SPREADSHEET: 'VNPOST_SPREADSHEET_ID',
  ROOT: 'VNPOST_ROOT_FOLDER_ID',
  DOCUMENT: 'VNPOST_DOCUMENT_FOLDER_ID',
  EVIDENCE: 'VNPOST_EVIDENCE_FOLDER_ID',
  REPORT: 'VNPOST_REPORT_FOLDER_ID',
  TEMPLATE: 'VNPOST_TEMPLATE_FOLDER_ID',
  ARCHIVE: 'VNPOST_ARCHIVE_FOLDER_ID',
  AI_KEY: 'VNPOST_AI_API_KEY',
  AI_MODEL: 'VNPOST_AI_MODEL'
};

const CAU_TRUC_SHEET = {
  'DON_VI': [
    'Mã đơn vị','Mã viết tắt','Tên đơn vị','Mã đơn vị cấp trên','Loại đơn vị',
    'Địa chỉ','Số điện thoại','Email','Mã người đứng đầu','Tên người đứng đầu',
    'Trạng thái','Ngày tạo','Người tạo','Ghi chú'
  ],
  'NGUOI_DUNG': [
    'Mã người dùng','Tên đăng nhập','Mật khẩu đã mã hóa','Họ và tên','Mã đơn vị',
    'Vai trò','Chức vụ','Số điện thoại','Email','Là lãnh đạo','Trạng thái',
    'Lần đăng nhập cuối','Ngày tạo','Người tạo','Ghi chú'
  ],
  'NHAN_SU': [
    'Mã nhân sự','Mã người dùng','Họ và tên','Mã đơn vị','Bộ phận','Chức vụ',
    'Chức danh ký','Là lãnh đạo','Quyền ký báo cáo','Quyền lập báo cáo',
    'Quyền duyệt báo cáo','Mã người quản lý','Số điện thoại','Email',
    'Trạng thái','Ngày tạo','Người tạo','Ghi chú'
  ],
  'VAN_BAN': [
    'Mã văn bản','Số văn bản','Ngày ban hành','Cơ quan ban hành','Trích yếu',
    'Nội dung tóm tắt','Mã tệp văn bản gốc','Đường dẫn văn bản gốc','Ngày nhận',
    'Hạn báo cáo','Người tải lên','Ngày tải lên','Trạng thái phân tích AI',
    'Trạng thái văn bản','Ghi chú'
  ],
  'YEU_CAU': [
    'Mã yêu cầu','Mã văn bản','Mã yêu cầu cha','Số thứ tự','Tên nội dung yêu cầu',
    'Nội dung yêu cầu nguyên văn','Trang nguồn','Trích dẫn từ văn bản',
    'Dữ liệu cần cung cấp','Đề cương gợi ý','Bắt buộc thực hiện','Thứ tự hiển thị',
    'Trạng thái','Người xác nhận','Ngày xác nhận'
  ],
  'BAO_CAO': [
    'Mã báo cáo','Mã văn bản','Mã đơn vị','Tên báo cáo','Kỳ báo cáo',
    'Người lập','Mã lãnh đạo phụ trách','Hạn hoàn thành','Trạng thái',
    'Ngày gửi duyệt','Người phê duyệt','Ngày phê duyệt','Phiên bản hiện tại',
    'Mã tệp Word cuối cùng','Đường dẫn tệp Word cuối cùng','Ngày tạo',
    'Ngày cập nhật','Ghi chú'
  ],
  'NOI_DUNG_BAO_CAO': [
    'Mã nội dung','Mã báo cáo','Mã yêu cầu','Tiêu đề mục','Nội dung báo cáo',
    'Số liệu','Đơn vị tính','Nguồn số liệu','Trạng thái minh chứng',
    'Người nhập','Người cập nhật','Ngày cập nhật','Phiên bản','Ghi chú'
  ],
  'GIAO_VIEC': [
    'Mã nhiệm vụ','Mã báo cáo','Mã yêu cầu','Mã người được giao',
    'Mã người giao','Nội dung nhiệm vụ','Mức độ ưu tiên','Thời hạn',
    'Trạng thái','Ngày hoàn thành','Ghi chú'
  ],
  'MINH_CHUNG': [
    'Mã minh chứng','Mã báo cáo','Mã nội dung','Tên tệp','Mã tệp trên Drive',
    'Đường dẫn tệp','Loại tệp','Người tải lên','Ngày tải lên','Mô tả'
  ],
  'DUYET_BAO_CAO': [
    'Mã lần duyệt','Mã báo cáo','Mã người duyệt','Hành động',
    'Ý kiến xử lý','Trạng thái trước','Trạng thái sau','Ngày thực hiện'
  ],
  'MAU_WORD': [
    'Mã mẫu Word','Tên mẫu','Loại đơn vị áp dụng','Mã tệp mẫu trên Drive',
    'Đường dẫn tệp mẫu','Mẫu mặc định','Trạng thái','Ngày cập nhật','Người cập nhật'
  ],
  'NHAT_KY': [
    'Mã nhật ký','Mã người dùng','Mã đơn vị','Hành động','Loại đối tượng',
    'Mã đối tượng','Nội dung chi tiết','Thời điểm thực hiện','Địa chỉ IP (nếu có)'
  ],
  'CAU_HINH': [
    'Tên cấu hình','Giá trị cấu hình','Mô tả','Người cập nhật','Ngày cập nhật'
  ],
  'AI_JOBS': [
    'Mã công việc AI','Mã văn bản','Mã báo cáo','Loại xử lý','Tên mô hình AI',
    'Phiên bản hướng dẫn AI','Trạng thái xử lý','Nội dung đầu vào',
    'Kết quả xử lý','Thông báo lỗi','Thời điểm tạo','Thời điểm hoàn thành'
  ],
  'THONG_BAO': [
    'Mã thông báo','Mã người nhận','Mã đơn vị','Tiêu đề','Nội dung',
    'Loại thông báo','Mã đối tượng liên quan','Đường dẫn mở','Đã đọc',
    'Thời điểm tạo','Thời điểm đọc'
  ],
  'PHIEN_BAN_BAO_CAO': [
    'Mã phiên bản','Mã báo cáo','Số phiên bản','Loại phiên bản',
    'Mã tệp Word','Đường dẫn tệp Word','Nội dung chụp tại thời điểm lưu',
    'Người tạo phiên bản','Thời điểm tạo','Ghi chú'
  ]
};

/** Cột khóa chính và tiền tố mã ngắn của từng Sheet */
const KHOA_CHINH = {
  DON_VI: ['Mã đơn vị', 'DV'],
  NGUOI_DUNG: ['Mã người dùng', 'NV'],
  NHAN_SU: ['Mã nhân sự', 'NS'],
  VAN_BAN: ['Mã văn bản', 'VB'],
  YEU_CAU: ['Mã yêu cầu', 'YC'],
  BAO_CAO: ['Mã báo cáo', 'BC'],
  NOI_DUNG_BAO_CAO: ['Mã nội dung', 'ND'],
  GIAO_VIEC: ['Mã nhiệm vụ', 'GV'],
  MINH_CHUNG: ['Mã minh chứng', 'MC'],
  DUYET_BAO_CAO: ['Mã lần duyệt', 'DY'],
  MAU_WORD: ['Mã mẫu Word', 'MW'],
  NHAT_KY: ['Mã nhật ký', 'NK'],
  CAU_HINH: ['Tên cấu hình', ''],
  AI_JOBS: ['Mã công việc AI', 'AI'],
  THONG_BAO: ['Mã thông báo', 'TB'],
  PHIEN_BAN_BAO_CAO: ['Mã phiên bản', 'PB']
};

const VAI_TRO = { ADMIN: 'ADMIN', LANH_DAO: 'LANH_DAO', NHAN_VIEN: 'NHAN_VIEN' };

const TRANG_THAI_BC = {
  DRAFT: 'Bản nháp',
  IN_PROGRESS: 'Đang thực hiện',
  SUBMITTED: 'Chờ duyệt',
  REVISION: 'Cần chỉnh sửa',
  APPROVED: 'Đã phê duyệt',
  EXPORTED: 'Đã xuất Word',
  REOPENED: 'Đã mở lại',
  CANCELLED: 'Đã hủy'
};

/** Trạng thái báo cáo cho phép sửa nội dung */
const TRANG_THAI_DUOC_SUA = ['DRAFT', 'IN_PROGRESS', 'REVISION', 'REOPENED'];

const GIOI_HAN_TEP_MB = 15;
const LOAI_TEP_CHO_PHEP = {
  'application/pdf': 'PDF',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'application/msword': 'DOC',
  'image/jpeg': 'JPG',
  'image/png': 'PNG'
};

/* ===================== LỚP TRUY CẬP DỮ LIỆU ===================== */

let __SS = null;
function ss_() {
  if (__SS) return __SS;
  const id = PropertiesService.getScriptProperties().getProperty(KHOA.SPREADSHEET);
  if (!id) throw new Error('Chưa khởi tạo hệ thống. Hãy chạy hàm caiDatHeThong() trong trình soạn thảo Apps Script.');
  __SS = SpreadsheetApp.openById(id);
  return __SS;
}

function sheet_(ten) {
  const sh = ss_().getSheetByName(ten);
  if (!sh) throw new Error('Không tìm thấy Sheet ' + ten + '. Hãy chạy lại caiDatHeThong().');
  return sh;
}

/** Đọc toàn bộ Sheet thành mảng đối tượng {Tên cột: giá trị, _row: số dòng} */
function docBang_(ten) {
  const sh = sheet_(ten);
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  if (lastCol === 0) return [];
  const values = sh.getRange(1, 1, Math.max(lastRow, 1), lastCol).getValues();
  const headers = values[0].map(String);
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (r.join('') === '') continue;
    const o = { _row: i + 1 };
    headers.forEach(function (h, j) { if (h) o[h] = r[j]; });
    rows.push(o);
  }
  return rows;
}

function tieuDe_(ten) {
  const sh = sheet_(ten);
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
}

/** Sinh mã ngắn kế tiếp, ví dụ BC00012. Gọi bên trong khóa. */
function maMoi_(ten) {
  const kc = KHOA_CHINH[ten];
  const prefix = kc[1];
  const props = PropertiesService.getScriptProperties();
  const key = 'SEQ_' + ten;
  let n = Number(props.getProperty(key) || 0);
  if (!n) {
    const sh = sheet_(ten);
    const headers = tieuDe_(ten);
    const col = headers.indexOf(kc[0]) + 1;
    const last = sh.getLastRow();
    if (col > 0 && last > 1) {
      sh.getRange(2, col, last - 1, 1).getValues().forEach(function (r) {
        const m = String(r[0]).match(/(\d+)$/);
        if (m) n = Math.max(n, Number(m[1]));
      });
    }
  }
  n++;
  props.setProperty(key, String(n));
  return prefix + ('00000' + n).slice(-Math.max(5, String(n).length));
}

function voiKhoa_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return fn(); } finally { lock.releaseLock(); }
}

/** Thêm một dòng. obj dùng tên cột tiếng Việt. Tự sinh mã nếu thiếu. */
function themDong_(ten, obj) {
  return voiKhoa_(function () {
    const kc = KHOA_CHINH[ten];
    if (kc && kc[1] && !obj[kc[0]]) obj[kc[0]] = maMoi_(ten);
    const headers = tieuDe_(ten);
    const row = headers.map(function (h) { return obj[h] === undefined ? '' : obj[h]; });
    sheet_(ten).appendRow(row);
    return obj;
  });
}

/** Thêm nhiều dòng một lần */
function themNhieuDong_(ten, list) {
  if (!list.length) return list;
  return voiKhoa_(function () {
    const kc = KHOA_CHINH[ten];
    const headers = tieuDe_(ten);
    const rows = list.map(function (obj) {
      if (kc && kc[1] && !obj[kc[0]]) obj[kc[0]] = maMoi_(ten);
      return headers.map(function (h) { return obj[h] === undefined ? '' : obj[h]; });
    });
    const sh = sheet_(ten);
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
    return list;
  });
}

/** Cập nhật dòng theo mã (không dùng số dòng làm khóa) */
function capNhatDong_(ten, ma, patch) {
  return voiKhoa_(function () {
    const kc = KHOA_CHINH[ten];
    const sh = sheet_(ten);
    const headers = tieuDe_(ten);
    const col = headers.indexOf(kc[0]) + 1;
    const last = sh.getLastRow();
    if (last < 2) throw new Error('Không tìm thấy ' + ma);
    const ids = sh.getRange(2, col, last - 1, 1).getValues();
    let rowIdx = -1;
    for (let i = 0; i < ids.length; i++) { if (String(ids[i][0]).trim() === String(ma).trim()) { rowIdx = i + 2; break; } }
    if (rowIdx < 0) throw new Error('Không tìm thấy ' + kc[0] + ': ' + ma);
    const range = sh.getRange(rowIdx, 1, 1, headers.length);
    const cur = range.getValues()[0];
    headers.forEach(function (h, j) { if (patch.hasOwnProperty(h)) cur[j] = patch[h]; });
    range.setValues([cur]);
    const o = {};
    headers.forEach(function (h, j) { o[h] = cur[j]; });
    return o;
  });
}

function timTheoMa_(ten, ma) {
  const kc = KHOA_CHINH[ten];
  const m = String(ma).trim();
  return docBang_(ten).filter(function (r) { return String(r[kc[0]]).trim() === m; })[0] || null;
}

/* ===================== CẤU HÌNH ===================== */

function layCauHinh_(ten, macDinh) {
  const r = docBang_('CAU_HINH').filter(function (x) { return x['Tên cấu hình'] === ten; })[0];
  return r && r['Giá trị cấu hình'] !== '' ? r['Giá trị cấu hình'] : macDinh;
}

function datCauHinh_(ten, giaTri, moTa, nguoi) {
  const r = docBang_('CAU_HINH').filter(function (x) { return x['Tên cấu hình'] === ten; })[0];
  if (r) {
    capNhatDong_('CAU_HINH', ten, { 'Giá trị cấu hình': giaTri, 'Người cập nhật': nguoi || 'HỆ THỐNG', 'Ngày cập nhật': new Date() });
  } else {
    themDong_('CAU_HINH', { 'Tên cấu hình': ten, 'Giá trị cấu hình': giaTri, 'Mô tả': moTa || '', 'Người cập nhật': nguoi || 'HỆ THỐNG', 'Ngày cập nhật': new Date() });
  }
}

function thuMuc_(khoa) {
  const id = PropertiesService.getScriptProperties().getProperty(khoa);
  if (!id) throw new Error('Thiếu cấu hình thư mục ' + khoa + '. Hãy chạy caiDatHeThong().');
  return DriveApp.getFolderById(id);
}

/* ===================== TIỆN ÍCH ===================== */

/** Chuyển dữ liệu sang dạng gửi được cho trình duyệt (Date -> chuỗi), bỏ cột nhạy cảm */
function raClient_(x) {
  if (x === null || x === undefined) return x;
  if (x instanceof Date) return Utilities.formatDate(x, Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ss");
  if (Array.isArray(x)) return x.map(raClient_);
  if (typeof x === 'object') {
    const o = {};
    Object.keys(x).forEach(function (k) {
      if (k === 'Mật khẩu đã mã hóa' || k === '_row') return;
      o[k] = raClient_(x[k]);
    });
    return o;
  }
  return x;
}

/** Nhận chuỗi yyyy-mm-dd từ giao diện -> Date */
function ngay_(s) {
  if (!s) return '';
  if (s instanceof Date) return s;
  const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const m2 = String(s).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m2) return new Date(Number(m2[3]), Number(m2[2]) - 1, Number(m2[1]));
  return '';
}

function dinhDangNgay_(d) {
  if (!(d instanceof Date)) return d ? String(d) : '';
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM/yyyy');
}

function laDung_(v) { return v === true || String(v).toUpperCase() === 'TRUE' || v === 'Có'; }

function chuoi_(v, max) {
  let s = v === null || v === undefined ? '' : String(v).trim();
  if (max && s.length > max) s = s.slice(0, max);
  // Chống chèn công thức vào Google Sheets
  if (/^[=+@]/.test(s)) s = "'" + s;
  return s;
}
