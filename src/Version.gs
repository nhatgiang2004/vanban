/**
 * VNPOST REPORT AI - Version.gs
 * Thông tin phiên bản. GitHub Action tự thay __BUILD__ bằng mã commit và __NGAY__ bằng ngày đẩy mã
 * mỗi lần cập nhật, để ứng dụng đang mở phát hiện có phiên bản mới và nhắc người dùng tải lại.
 */
const PHIEN_BAN_UNG_DUNG = {
  so: '1.1.0',
  ngay: '__NGAY__',
  build: '__BUILD__',
  ghiChu: 'Chuẩn hóa thể thức văn bản theo NĐ 30/2020/NĐ-CP; giao diện mới; ghi nhớ đăng nhập 30 ngày; cảnh báo phiên bản mới.'
};

function thongTinPhienBan_() {
  const ngay = /^\d{4}-\d{2}-\d{2}$/.test(PHIEN_BAN_UNG_DUNG.ngay) ? PHIEN_BAN_UNG_DUNG.ngay : '2026-12-10';
  return { so: PHIEN_BAN_UNG_DUNG.so, ngay: ngay, build: PHIEN_BAN_UNG_DUNG.build, ghiChu: PHIEN_BAN_UNG_DUNG.ghiChu };
}

/** Gọi từ giao diện (không cần đăng nhập) để kiểm tra phiên bản mới */
function getAppVersion() {
  return thongTinPhienBan_();
}
