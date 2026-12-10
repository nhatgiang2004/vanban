/**
 * VNPOST REPORT AI v1.0 - UserService.gs
 * Tài khoản (NGUOI_DUNG) gắn với hồ sơ nhân sự (NHAN_SU).
 * ADMIN quản lý toàn hệ thống; LÃNH ĐẠO quản lý nhân viên trong đơn vị mình.
 */

function getUsers(token) {
  return chay_(token, function (u) {
    canQuyen_(laAdmin_(u) || laLanhDao_(u));
    const ns = {};
    docBang_('NHAN_SU').forEach(function (x) { ns[x['Mã người dùng']] = x; });
    const dv = {};
    docBang_('DON_VI').forEach(function (x) { dv[x['Mã đơn vị']] = x['Tên đơn vị']; });
    return docBang_('NGUOI_DUNG').filter(function (x) {
      return laAdmin_(u) || x['Mã đơn vị'] === u['Mã đơn vị'];
    }).map(function (x) {
      const h = ns[x['Mã người dùng']] || {};
      return {
        ma: x['Mã người dùng'], tenDangNhap: x['Tên đăng nhập'], hoTen: x['Họ và tên'], maDonVi: x['Mã đơn vị'],
        tenDonVi: dv[x['Mã đơn vị']] || '', vaiTro: x['Vai trò'], chucVu: x['Chức vụ'], sdt: x['Số điện thoại'],
        email: x['Email'], laLanhDao: laDung_(x['Là lãnh đạo']), trangThai: x['Trạng thái'],
        dangNhapCuoi: x['Lần đăng nhập cuối'], boPhan: h['Bộ phận'] || '', chucDanhKy: h['Chức danh ký'] || '',
        quyenKy: laDung_(h['Quyền ký báo cáo']), quyenLap: h['Quyền lập báo cáo'] === '' ? true : laDung_(h['Quyền lập báo cáo']),
        quyenDuyet: laDung_(h['Quyền duyệt báo cáo'])
      };
    });
  });
}

/** Nhân viên trong một đơn vị (để giao việc) */
function getUnitUsers(token, maDonVi) {
  return chay_(token, function (u) {
    const dv = maDonVi || u['Mã đơn vị'];
    canQuyen_(laAdmin_(u) || dv === u['Mã đơn vị']);
    return docBang_('NGUOI_DUNG').filter(function (x) { return x['Mã đơn vị'] === dv && x['Trạng thái'] === 'Hoạt động'; })
      .map(function (x) { return { ma: x['Mã người dùng'], hoTen: x['Họ và tên'], chucVu: x['Chức vụ'], vaiTro: x['Vai trò'] }; });
  });
}

/** Tạo / cập nhật tài khoản và hồ sơ nhân sự. Trả về mật khẩu tạm khi tạo mới. */
function saveUser(token, d) {
  return chay_(token, function (u) {
    canQuyen_(laAdmin_(u) || laLanhDao_(u));
    const maDonVi = laAdmin_(u) ? chuoi_(d.maDonVi, 20) : u['Mã đơn vị'];
    if (!timTheoMa_('DON_VI', maDonVi)) throw new Error('Đơn vị không hợp lệ.');
    let vaiTro = d.vaiTro;
    if ([VAI_TRO.ADMIN, VAI_TRO.LANH_DAO, VAI_TRO.NHAN_VIEN].indexOf(vaiTro) < 0) vaiTro = VAI_TRO.NHAN_VIEN;
    if (!laAdmin_(u) && vaiTro !== VAI_TRO.NHAN_VIEN) throw new Error('Lãnh đạo chỉ được tạo tài khoản Nhân viên.');
    const hoTen = chuoi_(d.hoTen, 120);
    if (!hoTen) throw new Error('Vui lòng nhập họ và tên.');
    const laLD = vaiTro === VAI_TRO.LANH_DAO || !!d.laLanhDao;

    const tk = {
      'Họ và tên': hoTen, 'Mã đơn vị': maDonVi, 'Vai trò': vaiTro, 'Chức vụ': chuoi_(d.chucVu, 100),
      'Số điện thoại': chuoi_(d.sdt, 30), 'Email': chuoi_(d.email, 100), 'Là lãnh đạo': laLD
    };
    const hs = {
      'Họ và tên': hoTen, 'Mã đơn vị': maDonVi, 'Bộ phận': chuoi_(d.boPhan, 100), 'Chức vụ': chuoi_(d.chucVu, 100),
      'Chức danh ký': chuoi_(d.chucDanhKy, 100), 'Là lãnh đạo': laLD, 'Quyền ký báo cáo': !!d.quyenKy,
      'Quyền lập báo cáo': d.quyenLap !== false, 'Quyền duyệt báo cáo': laLD && d.quyenDuyet !== false,
      'Số điện thoại': chuoi_(d.sdt, 30), 'Email': chuoi_(d.email, 100)
    };

    let matKhauTam = null, ma = String(d.ma || '').trim(), doiMa = false;
    if (ma) {
      let cu = timTheoMa_('NGUOI_DUNG', ma);
      // Lần lưu trước đã đổi mã xong nhưng danh sách trên màn hình chưa tải lại: dùng mã mới
      const maMoiNhap = String(d.maMoi || '').trim();
      if (!cu && maMoiNhap && timTheoMa_('NGUOI_DUNG', maMoiNhap)) { ma = maMoiNhap; cu = timTheoMa_('NGUOI_DUNG', ma); d.maMoi = ''; }
      if (!cu) throw new Error('Không tìm thấy tài khoản có mã "' + ma + '". Hãy tải lại trang Nhân sự rồi thử lại.');
      canQuyen_(laAdmin_(u) || (cu['Mã đơn vị'] === u['Mã đơn vị'] && cu['Vai trò'] === VAI_TRO.NHAN_VIEN));
      // Đổi Mã người dùng (nếu có nhập mã mới khác mã cũ)
      const maMoi = String(d.maMoi || '').trim();
      if (maMoi && maMoi !== ma) {
        doiMaNguoiDung_(ma, maMoi, u);
        doiMa = ma === u['Mã người dùng'];
        ma = maMoi;
      }
      capNhatDong_('NGUOI_DUNG', ma, tk);
      const h = docBang_('NHAN_SU').filter(function (x) { return x['Mã người dùng'] === ma; })[0];
      if (h) capNhatDong_('NHAN_SU', h['Mã nhân sự'], hs);
      else { hs['Mã người dùng'] = ma; hs['Trạng thái'] = 'Hoạt động'; hs['Ngày tạo'] = new Date(); hs['Người tạo'] = u['Mã người dùng']; themDong_('NHAN_SU', hs); }
      ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Cập nhật tài khoản', 'Tài khoản', ma, hoTen);
    } else {
      const dn = String(d.tenDangNhap || '').trim().toLowerCase();
      if (!/^[a-z0-9._]{3,40}$/.test(dn)) throw new Error('Tên đăng nhập 3-40 ký tự, chỉ gồm chữ không dấu, số, dấu chấm, gạch dưới.');
      if (docBang_('NGUOI_DUNG').some(function (x) { return String(x['Tên đăng nhập']).toLowerCase() === dn; })) throw new Error('Tên đăng nhập đã tồn tại.');
      matKhauTam = taoMatKhauTam_();
      tk['Tên đăng nhập'] = dn; tk['Mật khẩu đã mã hóa'] = bamMatKhau_(matKhauTam);
      tk['Trạng thái'] = 'Hoạt động'; tk['Ngày tạo'] = new Date(); tk['Người tạo'] = u['Mã người dùng']; tk['Ghi chú'] = 'DOI_MAT_KHAU';
      const moi = themDong_('NGUOI_DUNG', tk);
      ma = moi['Mã người dùng'];
      hs['Mã người dùng'] = ma; hs['Trạng thái'] = 'Hoạt động'; hs['Ngày tạo'] = new Date(); hs['Người tạo'] = u['Mã người dùng'];
      themDong_('NHAN_SU', hs);
      ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Tạo tài khoản', 'Tài khoản', ma, dn);
    }
    if (d.laNguoiDungDau) capNhatDong_('DON_VI', maDonVi, { 'Mã người đứng đầu': ma, 'Tên người đứng đầu': hoTen });
    return { ma: ma, matKhauTam: matKhauTam, dangNhapLai: doiMa };
  });
}

function setUserStatus(token, ma, khoa) {
  return chay_(token, function (u) {
    const cu = timTheoMa_('NGUOI_DUNG', ma);
    if (!cu) throw new Error('Không tìm thấy tài khoản.');
    canQuyen_(laAdmin_(u) || (laLanhDao_(u) && cu['Mã đơn vị'] === u['Mã đơn vị'] && cu['Vai trò'] === VAI_TRO.NHAN_VIEN));
    if (ma === u['Mã người dùng']) throw new Error('Không thể tự khóa tài khoản của mình.');
    capNhatDong_('NGUOI_DUNG', ma, { 'Trạng thái': khoa ? 'Bị khóa' : 'Hoạt động' });
    if (khoa) xoaPhienGhiNhoCua_(ma);
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], khoa ? 'Khóa tài khoản' : 'Mở khóa tài khoản', 'Tài khoản', ma, '');
    return true;
  });
}

function resetUserPassword(token, ma) {
  return chay_(token, function (u) {
    const cu = timTheoMa_('NGUOI_DUNG', ma);
    if (!cu) throw new Error('Không tìm thấy tài khoản.');
    canQuyen_(laAdmin_(u) || (laLanhDao_(u) && cu['Mã đơn vị'] === u['Mã đơn vị'] && cu['Vai trò'] === VAI_TRO.NHAN_VIEN));
    const mk = MAT_KHAU_MAC_DINH;
    const ghiChu = String(cu['Ghi chú'] || '').replace('DOI_MAT_KHAU', '').trim();
    capNhatDong_('NGUOI_DUNG', ma, { 'Mật khẩu đã mã hóa': bamMatKhau_(mk), 'Ghi chú': (ghiChu ? ghiChu + ' ' : '') + 'DOI_MAT_KHAU' });
    xoaPhienGhiNhoCua_(ma);
    CacheService.getScriptCache().remove('SAI_' + String(cu['Tên đăng nhập']).toLowerCase());
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Cấp lại mật khẩu', 'Tài khoản', ma, '');
    return { matKhauTam: mk };
  });
}

/**
 * Các cột ở mọi Sheet lưu Mã người dùng. Khi đổi mã, tất cả được cập nhật theo.
 * NHAT_KY 'Mã đối tượng' chỉ cập nhật ở dòng có 'Loại đối tượng' = 'Tài khoản'.
 */
const COT_MA_NGUOI_DUNG = {
  NGUOI_DUNG: ['Mã người dùng', 'Người tạo'],
  NHAN_SU: ['Mã người dùng', 'Mã người quản lý', 'Người tạo'],
  DON_VI: ['Mã người đứng đầu', 'Người tạo'],
  VAN_BAN: ['Người tải lên'],
  YEU_CAU: ['Người xác nhận'],
  BAO_CAO: ['Người lập', 'Mã lãnh đạo phụ trách', 'Người phê duyệt'],
  NOI_DUNG_BAO_CAO: ['Người nhập', 'Người cập nhật'],
  GIAO_VIEC: ['Mã người được giao', 'Mã người giao'],
  MINH_CHUNG: ['Người tải lên'],
  DUYET_BAO_CAO: ['Mã người duyệt'],
  MAU_WORD: ['Người cập nhật'],
  NHAT_KY: ['Mã người dùng'],
  CAU_HINH: ['Người cập nhật'],
  THONG_BAO: ['Mã người nhận'],
  PHIEN_BAN_BAO_CAO: ['Người tạo phiên bản']
};

/** Đổi Mã người dùng cũ -> mới trên toàn bộ dữ liệu. Trả về số ô đã cập nhật. */
function doiMaNguoiDung_(cu, moi, nguoiThucHien) {
  if (!/^[A-Za-z0-9_.-]{2,20}$/.test(moi)) throw new Error('Mã người dùng 2-20 ký tự, chỉ gồm chữ không dấu, số, dấu chấm, gạch ngang, gạch dưới.');
  if (docBang_('NGUOI_DUNG').some(function (x) { return String(x['Mã người dùng']) === moi; })) throw new Error('Mã người dùng ' + moi + ' đã tồn tại.');
  let dem = 0;
  voiKhoa_(function () {
    Object.keys(COT_MA_NGUOI_DUNG).forEach(function (ten) {
      const sh = sheet_(ten), last = sh.getLastRow();
      if (last < 2) return;
      const tde = tieuDe_(ten);
      const cotLoai = ten === 'NHAT_KY' ? tde.indexOf('Loại đối tượng') : -1;
      const cotDT = ten === 'NHAT_KY' ? tde.indexOf('Mã đối tượng') : -1;
      const cacCot = COT_MA_NGUOI_DUNG[ten].map(function (c) { return tde.indexOf(c); }).filter(function (i) { return i >= 0; });
      if (cotDT >= 0) cacCot.push(cotDT);
      let loai = null;
      if (cotLoai >= 0) loai = sh.getRange(2, cotLoai + 1, last - 1, 1).getValues();
      cacCot.forEach(function (c) {
        const rg = sh.getRange(2, c + 1, last - 1, 1), v = rg.getValues();
        let doi = false;
        v.forEach(function (r, i) {
          if (String(r[0]).trim() !== String(cu).trim()) return;
          if (c === cotDT && (!loai || loai[i][0] !== 'Tài khoản')) return;
          r[0] = moi; doi = true; dem++;
        });
        if (doi) rg.setValues(v);
      });
    });
  });
  // Bộ đếm sinh mã tự động không được trùng với mã vừa đặt (vd NV00050)
  const m = moi.match(/^NV(\d+)$/);
  const props = PropertiesService.getScriptProperties();
  if (m && Number(m[1]) > Number(props.getProperty('SEQ_NGUOI_DUNG') || 0)) props.setProperty('SEQ_NGUOI_DUNG', String(Number(m[1])));
  // Phiên ghi nhớ đăng nhập của mã cũ: buộc đăng nhập lại
  xoaPhienGhiNhoCua_(cu);
  // Danh sách mã demo (để xoaDuLieuDemo vẫn đúng)
  try {
    const dm = JSON.parse(props.getProperty('DEMO_MA') || 'null');
    if (dm && dm.NGUOI_DUNG && dm.NGUOI_DUNG.indexOf(cu) >= 0) { dm.NGUOI_DUNG[dm.NGUOI_DUNG.indexOf(cu)] = moi; props.setProperty('DEMO_MA', JSON.stringify(dm)); }
  } catch (e) {}
  ghiNhatKy_(nguoiThucHien['Mã người dùng'] === cu ? moi : nguoiThucHien['Mã người dùng'], nguoiThucHien['Mã đơn vị'], 'Đổi mã người dùng', 'Tài khoản', moi, cu + ' -> ' + moi + ' (' + dem + ' ô dữ liệu)');
  return dem;
}
