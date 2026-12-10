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

    let matKhauTam = null, ma = d.ma;
    if (ma) {
      const cu = timTheoMa_('NGUOI_DUNG', ma);
      if (!cu) throw new Error('Không tìm thấy tài khoản.');
      canQuyen_(laAdmin_(u) || (cu['Mã đơn vị'] === u['Mã đơn vị'] && cu['Vai trò'] === VAI_TRO.NHAN_VIEN));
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
    return { ma: ma, matKhauTam: matKhauTam };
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
    const mk = taoMatKhauTam_();
    capNhatDong_('NGUOI_DUNG', ma, { 'Mật khẩu đã mã hóa': bamMatKhau_(mk), 'Ghi chú': 'DOI_MAT_KHAU' });
    xoaPhienGhiNhoCua_(ma);
    CacheService.getScriptCache().remove('SAI_' + String(cu['Tên đăng nhập']).toLowerCase());
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Cấp lại mật khẩu', 'Tài khoản', ma, '');
    return { matKhauTam: mk };
  });
}
