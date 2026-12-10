/**
 * VNPOST REPORT AI v1.0 - Auth.gs
 * Đăng nhập, phiên, phân quyền, đổi mật khẩu.
 * Mật khẩu: HMAC-SHA256 lặp nhiều vòng với salt riêng từng tài khoản (không lưu văn bản thuần).
 * Phiên: mã phiên ngẫu nhiên lưu ở CacheService, hết hạn tự động, gia hạn khi còn thao tác.
 */

const SO_VONG_BAM = 1000;

function bamMatKhau_(matKhau, salt, soVong) {
  salt = salt || Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now()));
  soVong = soVong || SO_VONG_BAM;
  let h = Utilities.computeHmacSha256Signature(String(matKhau), salt);
  for (let i = 1; i < soVong; i++) {
    h = Utilities.computeHmacSha256Signature(h, Utilities.newBlob(salt).getBytes());
  }
  return 'v1$' + soVong + '$' + salt + '$' + Utilities.base64EncodeWebSafe(h);
}

function kiemTraMatKhau_(matKhau, luu) {
  const p = String(luu || '').split('$');
  if (p.length !== 4 || p[0] !== 'v1') return false;
  const tinh = bamMatKhau_(matKhau, p[2], Number(p[1]));
  // So sánh thời gian hằng
  if (tinh.length !== luu.length) return false;
  let d = 0;
  for (let i = 0; i < tinh.length; i++) d |= tinh.charCodeAt(i) ^ luu.charCodeAt(i);
  return d === 0;
}

function taoMatKhauTam_() {
  const ky = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid());
  let s = '';
  for (let i = 0; i < 10; i++) s += ky.charAt((bytes[i] + 256) % ky.length);
  return s + '@' + ((bytes[11] + 256) % 90 + 10);
}

/** Mật khẩu mặc định khi cấp lại (người dùng sẽ được yêu cầu đổi khi đăng nhập) */
const MAT_KHAU_MAC_DINH = '123456';

/** Không áp quy tắc độ mạnh: chỉ cần không để trống */
function kiemTraDoManh_(mk) {
  if (!mk || !String(mk).length) throw new Error('Vui lòng nhập mật khẩu mới.');
}

/* ===================== PHIÊN ===================== */

function thoiHanPhienGiay_() {
  const gio = Number(layCauHinh_('Thời hạn phiên đăng nhập (giờ)', 6)) || 6;
  return Math.min(Math.max(gio, 1), 6) * 3600;
}

const NGAY_GHI_NHO = 30;

function taoPhien_(maNguoiDung, ghiNho) {
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  CacheService.getScriptCache().put('PH_' + token, maNguoiDung, thoiHanPhienGiay_());
  if (ghiNho) {
    // Ghi nhớ đăng nhập 30 ngày: lưu mã phiên (đã băm) ở Script Properties, hết hạn tự động
    const props = PropertiesService.getScriptProperties();
    props.setProperty('PHL_' + bamToken_(token), maNguoiDung + '|' + (Date.now() + NGAY_GHI_NHO * 86400000));
    donPhienHetHan_(props);
  }
  return token;
}

function bamToken_(token) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token))).slice(0, 40);
}

function phienGhiNho_(token) {
  const v = PropertiesService.getScriptProperties().getProperty('PHL_' + bamToken_(token));
  if (!v) return null;
  const p = v.split('|');
  if (Number(p[1]) < Date.now()) { PropertiesService.getScriptProperties().deleteProperty('PHL_' + bamToken_(token)); return null; }
  return p[0];
}

function donPhienHetHan_(props) {
  try {
    const all = props.getProperties(), now = Date.now();
    Object.keys(all).forEach(function (k) { if (k.indexOf('PHL_') === 0 && Number(String(all[k]).split('|')[1]) < now) props.deleteProperty(k); });
  } catch (e) {}
}

/** Đăng xuất khỏi mọi thiết bị đã ghi nhớ của một người dùng (khi khóa tài khoản, cấp lại mật khẩu) */
function xoaPhienGhiNhoCua_(maNguoiDung) {
  try {
    const props = PropertiesService.getScriptProperties(), all = props.getProperties();
    Object.keys(all).forEach(function (k) { if (k.indexOf('PHL_') === 0 && String(all[k]).split('|')[0] === maNguoiDung) props.deleteProperty(k); });
  } catch (e) {}
}

/** Xác thực phiên và trả về người dùng hiện tại (đọc lại từ Sheet để cập nhật vai trò / trạng thái) */
function xacThuc_(token) {
  if (!token || String(token).length < 40) throw new Error('PHIEN_HET_HAN');
  const cache = CacheService.getScriptCache();
  let uid = cache.get('PH_' + token);
  if (!uid) uid = phienGhiNho_(token);
  if (!uid) throw new Error('PHIEN_HET_HAN');
  const u = timTheoMa_('NGUOI_DUNG', uid);
  if (!u || u['Trạng thái'] !== 'Hoạt động') { cache.remove('PH_' + token); xoaPhienGhiNhoCua_(uid); throw new Error('PHIEN_HET_HAN'); }
  cache.put('PH_' + token, uid, thoiHanPhienGiay_()); // gia hạn
  const ns = docBang_('NHAN_SU').filter(function (x) { return x['Mã người dùng'] === uid; })[0] || {};
  u._nhanSu = ns;
  return u;
}

/**
 * Bọc mọi hàm gọi từ giao diện: xác thực phiên, bắt lỗi, chuyển dữ liệu.
 * Trả về { ok: true, data } hoặc { ok: false, error, code }.
 */
function chay_(token, fn) {
  try {
    const u = xacThuc_(token);
    return { ok: true, data: raClient_(fn(u)) };
  } catch (e) {
    const msg = String(e && e.message || e);
    if (msg === 'PHIEN_HET_HAN') return { ok: false, code: 'PHIEN_HET_HAN', error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' };
    if (msg.indexOf('không có quyền') < 0) console.error(msg, e && e.stack);
    return { ok: false, error: msg };
  }
}

/* ===================== QUYỀN ===================== */

function laAdmin_(u) { return u['Vai trò'] === VAI_TRO.ADMIN; }
function laLanhDao_(u) { return u['Vai trò'] === VAI_TRO.LANH_DAO; }

function canQuyen_(dk, thongBao) { if (!dk) throw new Error(thongBao || 'Bạn không có quyền thực hiện thao tác này.'); }

function nhiemVuCuaToi_(u, maBaoCao) {
  return docBang_('GIAO_VIEC').filter(function (g) {
    return g['Mã người được giao'] === u['Mã người dùng'] && (!maBaoCao || g['Mã báo cáo'] === maBaoCao) && g['Trạng thái'] !== 'Đã hủy';
  });
}

function coQuyenXemBaoCao_(u, bc) {
  if (laAdmin_(u)) return true;
  if (bc['Mã đơn vị'] !== u['Mã đơn vị']) return false;
  if (laLanhDao_(u)) return true;
  return bc['Người lập'] === u['Mã người dùng'] || nhiemVuCuaToi_(u, bc['Mã báo cáo']).length > 0;
}

function coQuyenSuaMuc_(u, bc, maYeuCau) {
  if (TRANG_THAI_DUOC_SUA.indexOf(bc['Trạng thái']) < 0) return false;
  if (laAdmin_(u)) return true;
  if (bc['Mã đơn vị'] !== u['Mã đơn vị']) return false;
  if (laLanhDao_(u) || bc['Người lập'] === u['Mã người dùng']) return true;
  return nhiemVuCuaToi_(u, bc['Mã báo cáo']).some(function (g) { return !g['Mã yêu cầu'] || g['Mã yêu cầu'] === maYeuCau; });
}

function coQuyenDuyet_(u, bc) {
  if (laAdmin_(u)) return true;
  // Không tự phê duyệt báo cáo do chính mình gửi duyệt
  const gui = docBang_('DUYET_BAO_CAO').filter(function (x) { return x['Mã báo cáo'] === bc['Mã báo cáo'] && x['Hành động'] === 'Gửi duyệt'; }).pop();
  if (gui && gui['Mã người duyệt'] === u['Mã người dùng']) return false;
  return laLanhDao_(u) && bc['Mã đơn vị'] === u['Mã đơn vị'];
}

/* ===================== HÀM GỌI TỪ GIAO DIỆN ===================== */

function loginUser(tenDangNhap, matKhau, ghiNho) {
  try {
    const dn = String(tenDangNhap || '').trim().toLowerCase();
    if (!dn || !matKhau) return { ok: false, error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' };
    const cache = CacheService.getScriptCache();
    const soSai = Number(cache.get('SAI_' + dn) || 0);
    const toiDa = Number(layCauHinh_('Số lần đăng nhập sai tối đa', 5)) || 5;
    if (soSai >= toiDa) return { ok: false, error: 'Tài khoản tạm khóa do đăng nhập sai nhiều lần. Thử lại sau 15 phút.' };

    const u = docBang_('NGUOI_DUNG').filter(function (x) { return String(x['Tên đăng nhập']).toLowerCase() === dn; })[0];
    if (!u || !kiemTraMatKhau_(matKhau, String(u['Mật khẩu đã mã hóa']))) {
      cache.put('SAI_' + dn, String(soSai + 1), 900);
      ghiNhatKy_(u ? u['Mã người dùng'] : '', u ? u['Mã đơn vị'] : '', 'Đăng nhập thất bại', 'Tài khoản', dn, 'Sai tên đăng nhập hoặc mật khẩu');
      return { ok: false, error: 'Tên đăng nhập hoặc mật khẩu không đúng.' };
    }
    if (u['Trạng thái'] !== 'Hoạt động') return { ok: false, error: 'Tài khoản đã bị khóa. Liên hệ quản trị viên.' };

    cache.remove('SAI_' + dn);
    capNhatDong_('NGUOI_DUNG', u['Mã người dùng'], { 'Lần đăng nhập cuối': new Date() });
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Đăng nhập', 'Tài khoản', u['Mã người dùng'], '');
    const token = taoPhien_(u['Mã người dùng'], !!ghiNho);
    return { ok: true, data: { token: token, user: hoSoNguoiDung_(xacThuc_(token)) } };
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  }
}

function logoutUser(token) {
  try { CacheService.getScriptCache().remove('PH_' + token); PropertiesService.getScriptProperties().deleteProperty('PHL_' + bamToken_(token)); } catch (e) {}
  return { ok: true };
}

function getCurrentUser(token) {
  return chay_(token, function (u) { return hoSoNguoiDung_(u); });
}

function changePassword(token, matKhauCu, matKhauMoi) {
  return chay_(token, function (u) {
    if (!kiemTraMatKhau_(matKhauCu, String(u['Mật khẩu đã mã hóa']))) throw new Error('Mật khẩu hiện tại không đúng.');
    kiemTraDoManh_(matKhauMoi);
    const ghiChu = String(u['Ghi chú'] || '').replace('DOI_MAT_KHAU', '').trim();
    capNhatDong_('NGUOI_DUNG', u['Mã người dùng'], { 'Mật khẩu đã mã hóa': bamMatKhau_(matKhauMoi), 'Ghi chú': ghiChu });
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Đổi mật khẩu', 'Tài khoản', u['Mã người dùng'], '');
    return true;
  });
}

/** Thông tin hồ sơ gửi về giao diện + danh sách menu theo vai trò */
function hoSoNguoiDung_(u) {
  const dv = timTheoMa_('DON_VI', u['Mã đơn vị']) || {};
  const ns = u._nhanSu || {};
  const vt = u['Vai trò'];
  const menu = [{ id: 'dashboard', ten: 'Trang chủ', icon: 'layout-dashboard' },
    { id: 'documents', ten: 'Văn bản chỉ đạo', icon: 'file-text' },
    { id: 'reports', ten: vt === VAI_TRO.NHAN_VIEN ? 'Báo cáo của tôi' : 'Báo cáo', icon: 'clipboard-list' },
    { id: 'tasks', ten: 'Nhiệm vụ', icon: 'list-checks' }];
  if (vt !== VAI_TRO.NHAN_VIEN) menu.push({ id: 'approval', ten: 'Duyệt báo cáo', icon: 'badge-check' });
  if (vt !== VAI_TRO.NHAN_VIEN) menu.push({ id: 'users', ten: 'Quản lý nhân sự', icon: 'users' });
  if (vt === VAI_TRO.ADMIN) {
    menu.push({ id: 'units', ten: 'Quản lý đơn vị', icon: 'building-2' });
    menu.push({ id: 'logs', ten: 'Nhật ký', icon: 'history' });
    menu.push({ id: 'settings', ten: 'Cấu hình hệ thống', icon: 'settings' });
  }
  return {
    maNguoiDung: u['Mã người dùng'], tenDangNhap: u['Tên đăng nhập'], hoTen: u['Họ và tên'],
    maDonVi: u['Mã đơn vị'], tenDonVi: dv['Tên đơn vị'] || '', vaiTro: vt,
    tenVaiTro: { ADMIN: 'Quản trị hệ thống', LANH_DAO: 'Lãnh đạo', NHAN_VIEN: 'Nhân viên' }[vt] || vt,
    chucVu: u['Chức vụ'] || ns['Chức vụ'] || '', boPhan: ns['Bộ phận'] || '',
    laLanhDao: laDung_(u['Là lãnh đạo']), canDoiMatKhau: String(u['Ghi chú'] || '').indexOf('DOI_MAT_KHAU') >= 0,
    menu: menu
  };
}
