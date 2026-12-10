/**
 * VNPOST REPORT AI v1.0 - Code.gs
 * - doGet(): mở Web App (sửa lỗi "Không tìm thấy hàm tập lệnh: doGet").
 * - caiDatHeThong(): khởi tạo / bổ sung dữ liệu. Chạy được nhiều lần, không tạo trùng.
 *
 * Hàm cũ khoiTaoHeThongVNPOST() vẫn dùng được (gọi sang caiDatHeThong()).
 * Đã sửa lỗi dòng 105 bản cũ: getProperty dùng đúng khóa 'VNPOST_SPREADSHEET_ID'.
 */

function doGet(e) {
  const t = HtmlService.createTemplateFromFile('Index');
  const gd = cauHinhGiaoDien_();
  // Mở từ trang GitHub Pages (khung nhúng): ?embed=1
  gd.nhung = !!(e && e.parameter && e.parameter.embed === '1');
  t.gd = gd;
  t.gdJson = JSON.stringify(gd).replace(/</g, '\\u003c');
  const out = t.evaluate()
    .setTitle(gd.tieuDe || 'VNPOST REPORT AI')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover')
    .addMetaTag('mobile-web-app-capable', 'yes')
    .addMetaTag('apple-mobile-web-app-capable', 'yes')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  // Apps Script chỉ cho phép các thẻ meta: viewport, mobile-web-app-capable, apple-mobile-web-app-capable, google-site-verification
  // Biểu tượng ứng dụng (favicon / khi thêm vào màn hình chính): dùng Logo nếu là ảnh PNG/ICO
  try { out.setFaviconUrl(gd.logo || 'https://ssl.gstatic.com/docs/script/images/favicon.ico'); } catch (err) {}
  return out;
}

/** Chuyển link chia sẻ Google Drive thành link ảnh hiển thị trực tiếp; chỉ nhận https */
function linkAnh_(url) {
  url = String(url || '').trim();
  if (!/^https:\/\//i.test(url)) return '';
  const m = url.match(/\/d\/([A-Za-z0-9_-]{20,})/) || url.match(/[?&]id=([A-Za-z0-9_-]{20,})/);
  if (/drive\.google\.com|docs\.google\.com/.test(url) && m) return 'https://lh3.googleusercontent.com/d/' + m[1];
  return url.replace(/["'<>()\\\s]/g, '');
}

/** Cấu hình hiển thị công khai cho màn hình đăng nhập và khung ứng dụng (không chứa dữ liệu nhạy cảm) */
function cauHinhGiaoDien_() {
  const ch = {};
  try { docBang_('CAU_HINH').forEach(function (r) { ch[r['Tên cấu hình']] = r['Giá trị cấu hình']; }); } catch (err) {}
  // Thiếu tệp Version.gs vẫn mở được app (chỉ mất cảnh báo phiên bản)
  const v = typeof thongTinPhienBan_ === 'function' ? thongTinPhienBan_() : { so: '1.1.0', ngay: '', build: '' };
  const g = function (k, md) { return ch[k] === undefined || ch[k] === '' ? md : ch[k]; };
  let url = '';
  try { url = ScriptApp.getService().getUrl(); } catch (err) {}
  return {
    tieuDe: String(g('Tiêu đề hiển thị', CAU_HINH_KHOI_TAO.TEN_HE_THONG)),
    tieuDeDam: laDung_(g('Tiêu đề - chữ đậm', true)), tieuDeGach: laDung_(g('Tiêu đề - gạch chân', false)),
    donVi: String(g('Đơn vị hiển thị', CAU_HINH_KHOI_TAO.TEN_CO_QUAN)),
    donViDam: laDung_(g('Đơn vị - chữ đậm', true)), donViGach: laDung_(g('Đơn vị - gạch chân', false)),
    moTa: CAU_HINH_KHOI_TAO.TEN_DAY_DU,
    logo: linkAnh_(g('Logo', '')), nen: linkAnh_(g('Ảnh nền đăng nhập (desktop)', '')),
    thongBao: String(g('Thông báo đăng nhập', '')),
    ngayCapNhat: (function (x) { return x instanceof Date ? Utilities.formatDate(x, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(x || v.ngay); })(g('Ngày cập nhật', '')),
    phienBan: v.so, build: v.build, url: url
  };
}

/** Chèn file HTML con (CSS.html, JS.html) vào Index.html */
function include(ten) {
  return HtmlService.createHtmlOutputFromFile(ten).getContent();
}

/* ============================================================
 * KHỞI TẠO / NÂNG CẤP HỆ THỐNG - chạy trong trình soạn thảo
 * ============================================================ */

function khoiTaoHeThongVNPOST() { return caiDatHeThong(); }

function caiDatHeThong() {
  const props = PropertiesService.getScriptProperties();
  let ss;
  const idCu = props.getProperty(KHOA.SPREADSHEET);

  // 1. Thư mục Drive
  let thuMucGoc = null;
  try { if (props.getProperty(KHOA.ROOT)) thuMucGoc = DriveApp.getFolderById(props.getProperty(KHOA.ROOT)); } catch (e) { thuMucGoc = null; }
  if (!thuMucGoc) {
    thuMucGoc = DriveApp.createFolder(CAU_HINH_KHOI_TAO.TEN_THU_MUC_GOC);
    props.setProperty(KHOA.ROOT, thuMucGoc.getId());
  }
  const thuMucCon = [
    [KHOA.DOCUMENT, '01_VAN_BAN_CAP_TREN'],
    [KHOA.EVIDENCE, '02_TAI_LIEU_MINH_CHUNG'],
    [KHOA.REPORT, '03_BAO_CAO_WORD'],
    [KHOA.TEMPLATE, '04_MAU_WORD'],
    [KHOA.ARCHIVE, '05_LUU_TRU']
  ];
  thuMucCon.forEach(function (tm) {
    let ok = false;
    try { if (props.getProperty(tm[0])) { DriveApp.getFolderById(props.getProperty(tm[0])); ok = true; } } catch (e) { ok = false; }
    if (!ok) {
      const it = thuMucGoc.getFoldersByName(tm[1]);
      const f = it.hasNext() ? it.next() : thuMucGoc.createFolder(tm[1]);
      props.setProperty(tm[0], f.getId());
    }
  });

  // 2. Bảng tính trung tâm
  if (idCu) {
    try { ss = SpreadsheetApp.openById(idCu); } catch (e) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create(CAU_HINH_KHOI_TAO.TEN_TEP_DU_LIEU);
    DriveApp.getFileById(ss.getId()).moveTo(thuMucGoc);
    props.setProperty(KHOA.SPREADSHEET, ss.getId());
  }
  __SS = ss;

  // 3. Sheet và cột: tạo Sheet thiếu, bổ sung cột thiếu vào cuối (không xóa, không đảo cột cũ)
  const tenSheets = Object.keys(CAU_TRUC_SHEET);
  const baoCaoSheet = [];
  tenSheets.forEach(function (ten) {
    const headers = CAU_TRUC_SHEET[ten];
    let sh = ss.getSheetByName(ten);
    if (!sh) {
      const sheets = ss.getSheets();
      // Đổi tên Sheet mặc định "Sheet1"/"Trang tính1" nếu còn trống
      if (sheets.length === 1 && sheets[0].getLastRow() === 0 && !CAU_TRUC_SHEET[sheets[0].getName()]) {
        sh = sheets[0]; sh.setName(ten);
      } else {
        sh = ss.insertSheet(ten);
      }
      dinhDangSheet_(sh, headers);
      baoCaoSheet.push(ten + ': tạo mới');
      return;
    }
    const hienCo = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String) : [];
    const thieu = headers.filter(function (h) { return hienCo.indexOf(h) < 0; });
    if (!hienCo.length) {
      dinhDangSheet_(sh, headers);
      baoCaoSheet.push(ten + ': tạo tiêu đề');
    } else if (thieu.length) {
      const start = hienCo.length + 1;
      if (sh.getMaxColumns() < hienCo.length + thieu.length) sh.insertColumnsAfter(sh.getMaxColumns(), hienCo.length + thieu.length - sh.getMaxColumns());
      sh.getRange(1, start, 1, thieu.length).setValues([thieu])
        .setBackground(CAU_HINH_KHOI_TAO.MAU_TIEU_DE).setFontColor('#FFFFFF').setFontWeight('bold');
      baoCaoSheet.push(ten + ': bổ sung cột ' + thieu.join(', '));
    }
  });

  // Xóa Sheet mặc định trống còn sót
  ss.getSheets().forEach(function (s) {
    if (!CAU_TRUC_SHEET[s.getName()] && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s);
  });

  // 4. Cấu hình mặc định (chỉ ghi khi chưa có)
  const cauHinh = {
    'Tên hệ thống': [CAU_HINH_KHOI_TAO.TEN_HE_THONG, 'Tên hiển thị của hệ thống'],
    'Phiên bản hệ thống': [CAU_HINH_KHOI_TAO.PHIEN_BAN, 'Phiên bản mã nguồn'],
    'Tên cơ quan': [CAU_HINH_KHOI_TAO.TEN_CO_QUAN, 'Tên cơ quan dùng trên báo cáo'],
    'Tên cơ quan cấp trên': [CAU_HINH_KHOI_TAO.TEN_CO_QUAN_CAP_TREN, 'Dòng cơ quan chủ quản trên báo cáo'],
    'Địa danh': [CAU_HINH_KHOI_TAO.DIA_DANH, 'Địa danh ghi ở dòng ngày tháng'],
    'Logo': ['', 'Link ảnh logo (https hoặc link chia sẻ Google Drive, nên là PNG vuông)'],
    'Mã thư mục gốc': [props.getProperty(KHOA.ROOT), 'Thư mục Drive gốc'],
    'Mã thư mục văn bản': [props.getProperty(KHOA.DOCUMENT), 'Thư mục văn bản cấp trên'],
    'Mã thư mục minh chứng': [props.getProperty(KHOA.EVIDENCE), 'Thư mục minh chứng'],
    'Mã thư mục báo cáo Word': [props.getProperty(KHOA.REPORT), 'Thư mục báo cáo Word'],
    'Mã thư mục mẫu Word': [props.getProperty(KHOA.TEMPLATE), 'Thư mục mẫu Word'],
    'Mã thư mục lưu trữ': [props.getProperty(KHOA.ARCHIVE), 'Thư mục lưu trữ'],
    'Mã bảng tính dữ liệu': [ss.getId(), 'Spreadsheet trung tâm'],
    'Đường dẫn bảng tính dữ liệu': [ss.getUrl(), 'Đường dẫn Spreadsheet'],
    'Thời hạn phiên đăng nhập (giờ)': ['6', 'Tối đa 6 giờ do giới hạn CacheService'],
    'Số lần đăng nhập sai tối đa': ['5', 'Vượt quá sẽ tạm khóa 15 phút'],
    'Mô hình AI': ['claude-opus-5-5', 'Tên mô hình AI dùng để phân tích'],
    'Email thông báo': ['', 'Email nhận thông báo hệ thống (tùy chọn)'],
    'Tiêu đề hiển thị': [CAU_HINH_KHOI_TAO.TEN_HE_THONG, 'Tiêu đề hiển thị trên màn hình đăng nhập và khung ứng dụng'],
    'Tiêu đề - chữ đậm': ['TRUE', 'TRUE/FALSE'],
    'Tiêu đề - gạch chân': ['FALSE', 'TRUE/FALSE'],
    'Đơn vị hiển thị': [CAU_HINH_KHOI_TAO.TEN_CO_QUAN, 'Tên đơn vị hiển thị dưới tiêu đề'],
    'Đơn vị - chữ đậm': ['TRUE', 'TRUE/FALSE'],
    'Đơn vị - gạch chân': ['FALSE', 'TRUE/FALSE'],
    'Ảnh nền đăng nhập (desktop)': ['', 'Link ảnh nền toàn màn hình trên máy tính (https hoặc link chia sẻ Google Drive)'],
    'Thông báo đăng nhập': ['', 'Thông báo hiển thị trên màn hình đăng nhập'],
    'Ngày cập nhật': ['', 'Để trống: tự lấy theo ngày phát hành phiên bản'],
    'Kiểu xuất Word': ['Chuẩn NĐ 30', 'Chuẩn NĐ 30 (thể thức Nghị định 30/2020/NĐ-CP, mặc định) hoặc Mẫu Google Docs (mẫu ADMIN tự thiết kế)'],
    'Trạng thái khởi tạo': ['Đã khởi tạo cấu trúc dữ liệu', '']
  };
  const daCo = docBang_('CAU_HINH').map(function (r) { return r['Tên cấu hình']; });
  const moi = Object.keys(cauHinh).filter(function (k) { return daCo.indexOf(k) < 0; }).map(function (k) {
    return { 'Tên cấu hình': k, 'Giá trị cấu hình': cauHinh[k][0], 'Mô tả': cauHinh[k][1], 'Người cập nhật': 'HỆ THỐNG', 'Ngày cập nhật': new Date() };
  });
  themNhieuDong_('CAU_HINH', moi);

  // 5. Dữ liệu mẫu đơn vị + tài khoản
  const taiKhoanMoi = taoDuLieuMau_();

  Logger.log('================ KẾT QUẢ CÀI ĐẶT ================');
  Logger.log('Bảng tính: ' + ss.getUrl());
  Logger.log('Thư mục Drive: ' + thuMucGoc.getUrl());
  baoCaoSheet.forEach(function (x) { Logger.log('Sheet ' + x); });
  if (taiKhoanMoi.length) {
    Logger.log('---- TÀI KHOẢN MỚI TẠO (mật khẩu tạm, chỉ hiện MỘT LẦN, hãy đổi sau khi đăng nhập) ----');
    taiKhoanMoi.forEach(function (t) { Logger.log(t.vaiTro + ' | ' + t.ten + ' | Tên đăng nhập: ' + t.dn + ' | Mật khẩu tạm: ' + t.mk); });
  } else {
    Logger.log('Không tạo tài khoản mới (đã có dữ liệu). Dùng datLaiMatKhauAdmin() nếu quên mật khẩu admin.');
  }
  Logger.log('Bước tiếp theo: Triển khai > Tạo bản triển khai mới > Ứng dụng web.');
  return { spreadsheetUrl: ss.getUrl(), folderUrl: thuMucGoc.getUrl(), taiKhoan: taiKhoanMoi.length };
}

function dinhDangSheet_(sheet, headers) {
  sheet.clear();
  if (sheet.getMaxColumns() < headers.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.setFrozenRows(1);
  sheet.setTabColor(CAU_HINH_KHOI_TAO.MAU_TIEU_DE);
  sheet.setRowHeight(1, 42);
  sheet.getRange(1, 1, 1, headers.length)
    .setBackground(CAU_HINH_KHOI_TAO.MAU_TIEU_DE)
    .setFontColor(CAU_HINH_KHOI_TAO.MAU_CHU_TIEU_DE)
    .setFontWeight('bold').setFontFamily('Arial').setFontSize(10)
    .setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true);
  sheet.getRange(1, 1, Math.min(sheet.getMaxRows(), 1000), headers.length).setFontFamily('Arial').setVerticalAlignment('middle');
  headers.forEach(function (h, i) { sheet.setColumnWidth(i + 1, Math.min(Math.max(h.length * 8 + 30, 120), 260)); });
}

/** Tạo cơ cấu tổ chức mẫu và tài khoản ADMIN, chỉ khi chưa có */
function taoDuLieuMau_() {
  const ketQua = [];
  const now = new Date();

  if (!docBang_('DON_VI').length) {
    const tinh = themDong_('DON_VI', { 'Mã viết tắt': 'BDT-TH', 'Tên đơn vị': 'Bưu điện tỉnh Thanh Hóa', 'Mã đơn vị cấp trên': '', 'Loại đơn vị': 'Bưu điện tỉnh', 'Địa chỉ': 'TP. Thanh Hóa', 'Trạng thái': 'Hoạt động', 'Ngày tạo': now, 'Người tạo': 'HỆ THỐNG' });
    const maTinh = tinh['Mã đơn vị'];
    themNhieuDong_('DON_VI', [
      { 'Mã viết tắt': 'P-KHKD', 'Tên đơn vị': 'Phòng Kế hoạch - Kinh doanh', 'Mã đơn vị cấp trên': maTinh, 'Loại đơn vị': 'Phòng chức năng', 'Trạng thái': 'Hoạt động', 'Ngày tạo': now, 'Người tạo': 'HỆ THỐNG' },
      { 'Mã viết tắt': 'P-TCHC', 'Tên đơn vị': 'Phòng Tổ chức - Hành chính', 'Mã đơn vị cấp trên': maTinh, 'Loại đơn vị': 'Phòng chức năng', 'Trạng thái': 'Hoạt động', 'Ngày tạo': now, 'Người tạo': 'HỆ THỐNG' },
      { 'Mã viết tắt': 'BDKV-THH', 'Tên đơn vị': 'Bưu điện khu vực Thiệu Hóa', 'Mã đơn vị cấp trên': maTinh, 'Loại đơn vị': 'Bưu điện khu vực', 'Trạng thái': 'Hoạt động', 'Ngày tạo': now, 'Người tạo': 'HỆ THỐNG' },
      { 'Mã viết tắt': 'BDKV-DS', 'Tên đơn vị': 'Bưu điện khu vực Đông Sơn', 'Mã đơn vị cấp trên': maTinh, 'Loại đơn vị': 'Bưu điện khu vực', 'Trạng thái': 'Hoạt động', 'Ngày tạo': now, 'Người tạo': 'HỆ THỐNG' }
    ]);
  }

  const donVi = docBang_('DON_VI');
  const maTheoVietTat = function (vt) {
    const d = donVi.filter(function (x) { return x['Mã viết tắt'] === vt; })[0] || donVi[0];
    return d['Mã đơn vị'];
  };
  const nguoiDung = docBang_('NGUOI_DUNG');
  const coAdmin = nguoiDung.some(function (u) { return u['Vai trò'] === VAI_TRO.ADMIN; });
  if (!coAdmin) {
    const mau = [
      { dn: 'admin', ten: 'Quản trị hệ thống', dv: maTheoVietTat('BDT-TH'), vt: VAI_TRO.ADMIN, cv: 'Quản trị viên', bp: 'Phòng Tổ chức - Hành chính', ld: false },
      { dn: 'gd.thieuhoa', ten: 'Giám đốc BĐKV Thiệu Hóa (mẫu)', dv: maTheoVietTat('BDKV-THH'), vt: VAI_TRO.LANH_DAO, cv: 'Giám đốc', bp: 'Ban Giám đốc', ld: true },
      { dn: 'nv.thieuhoa', ten: 'Nhân viên BĐKV Thiệu Hóa (mẫu)', dv: maTheoVietTat('BDKV-THH'), vt: VAI_TRO.NHAN_VIEN, cv: 'Nhân viên kinh doanh', bp: 'Tổ Kinh doanh', ld: false }
    ];
    mau.forEach(function (m) {
      if (nguoiDung.some(function (u) { return String(u['Tên đăng nhập']).toLowerCase() === m.dn; })) return;
      const mk = taoMatKhauTam_();
      const u = themDong_('NGUOI_DUNG', {
        'Tên đăng nhập': m.dn, 'Mật khẩu đã mã hóa': bamMatKhau_(mk), 'Họ và tên': m.ten,
        'Mã đơn vị': m.dv, 'Vai trò': m.vt, 'Chức vụ': m.cv, 'Là lãnh đạo': m.ld,
        'Trạng thái': 'Hoạt động', 'Ngày tạo': now, 'Người tạo': 'HỆ THỐNG', 'Ghi chú': 'DOI_MAT_KHAU'
      });
      themDong_('NHAN_SU', {
        'Mã người dùng': u['Mã người dùng'], 'Họ và tên': m.ten, 'Mã đơn vị': m.dv, 'Bộ phận': m.bp,
        'Chức vụ': m.cv, 'Chức danh ký': m.ld ? 'GIÁM ĐỐC' : '', 'Là lãnh đạo': m.ld,
        'Quyền ký báo cáo': m.ld, 'Quyền lập báo cáo': true, 'Quyền duyệt báo cáo': m.ld || m.vt === VAI_TRO.ADMIN,
        'Trạng thái': 'Hoạt động', 'Ngày tạo': now, 'Người tạo': 'HỆ THỐNG'
      });
      if (m.ld) capNhatDong_('DON_VI', m.dv, { 'Mã người đứng đầu': u['Mã người dùng'], 'Tên người đứng đầu': m.ten });
      ketQua.push({ vaiTro: m.vt, ten: m.ten, dn: m.dn, mk: mk });
    });
  }
  return ketQua;
}

/** Chạy khi quên mật khẩu admin: in mật khẩu tạm mới ra Nhật ký thực thi */
function datLaiMatKhauAdmin() {
  const u = docBang_('NGUOI_DUNG').filter(function (x) { return x['Vai trò'] === VAI_TRO.ADMIN; })[0];
  if (!u) throw new Error('Chưa có tài khoản ADMIN. Hãy chạy caiDatHeThong().');
  const mk = taoMatKhauTam_();
  capNhatDong_('NGUOI_DUNG', u['Mã người dùng'], { 'Mật khẩu đã mã hóa': bamMatKhau_(mk), 'Trạng thái': 'Hoạt động', 'Ghi chú': 'DOI_MAT_KHAU' });
  CacheService.getScriptCache().remove('SAI_' + String(u['Tên đăng nhập']).toLowerCase());
  Logger.log('Tài khoản: ' + u['Tên đăng nhập'] + ' | Mật khẩu tạm mới: ' + mk);
}

/** Kiểm tra nhanh cấu trúc (giữ từ bản cũ) */
function kiemTraCauTrucHeThong() {
  const ss = ss_();
  const ketQua = Object.keys(CAU_TRUC_SHEET).map(function (ten) {
    const sh = ss.getSheetByName(ten);
    return [ten, sh ? 'Đã có' : 'Thiếu', sh ? sh.getLastColumn() : 0, sh ? Math.max(sh.getLastRow() - 1, 0) : 0];
  });
  ketQua.forEach(function (r) { Logger.log(r[0] + ' | ' + r[1] + ' | Số cột: ' + r[2] + ' | Số dòng dữ liệu: ' + r[3]); });
  return ketQua;
}

function layBangTinhHeThong() { return ss_(); }

/**
 * CHẠY HÀM NÀY TRONG TRÌNH SOẠN THẢO mỗi khi app báo thiếu quyền
 * (vd: "Bạn không có quyền thực hiện lệnh gọi UrlFetchApp.fetch").
 * Hàm gọi thử từng dịch vụ để Google hiện màn hình cấp quyền đầy đủ:
 * Sheets, Drive, Docs, gọi Internet (AI), bộ nhớ đệm.
 */
function capQuyenHeThong() {
  const kq = [];
  const thu = function (ten, fn) { try { fn(); kq.push('✔ ' + ten); } catch (e) { kq.push('✘ ' + ten + ': ' + e.message); } };
  thu('Google Sheets', function () { SpreadsheetApp.getActiveSpreadsheet(); ss_(); });
  thu('Google Drive', function () { DriveApp.getRootFolder().getName(); });
  thu('Google Docs (xuất Word theo mẫu)', function () { DocumentApp.getActiveDocument(); });
  thu('Gọi Internet - UrlFetchApp (AI)', function () { UrlFetchApp.fetch('https://www.google.com/generate_204', { muteHttpExceptions: true }); });
  thu('Bộ nhớ đệm, khóa', function () { CacheService.getScriptCache().get('x'); LockService.getScriptLock(); });
  kq.forEach(function (x) { Logger.log(x); });
  Logger.log('Xong. Nếu tất cả đều ✔: vào Triển khai > Quản lý bản triển khai > Sửa > Phiên bản mới > Triển khai.');
  return kq;
}
