/**
 * VNPOST REPORT AI v1.0 - UnitService.gs
 * Danh mục đơn vị, cây tổ chức.
 */

function getUnits(token) {
  return chay_(token, function (u) {
    const ds = docBang_('DON_VI');
    if (laAdmin_(u)) return ds;
    return ds.filter(function (d) { return d['Mã đơn vị'] === u['Mã đơn vị']; });
  });
}

/** Danh sách rút gọn mọi đơn vị đang hoạt động (để chọn đơn vị nhận văn bản) */
function getUnitOptions(token) {
  return chay_(token, function (u) {
    return docBang_('DON_VI').filter(function (d) {
      return d['Trạng thái'] === 'Hoạt động' && (laAdmin_(u) || d['Mã đơn vị'] === u['Mã đơn vị']);
    }).map(function (d) { return { ma: d['Mã đơn vị'], ten: d['Tên đơn vị'], cha: d['Mã đơn vị cấp trên'], loai: d['Loại đơn vị'] }; });
  });
}

function saveUnit(token, data) {
  return chay_(token, function (u) {
    canQuyen_(laAdmin_(u), 'Chỉ ADMIN được quản lý đơn vị.');
    const ten = chuoi_(data.ten, 200);
    if (!ten) throw new Error('Vui lòng nhập tên đơn vị.');
    if (data.cha && data.cha === data.ma) throw new Error('Đơn vị cấp trên không được là chính nó.');
    const obj = {
      'Mã viết tắt': chuoi_(data.vietTat, 30), 'Tên đơn vị': ten, 'Mã đơn vị cấp trên': chuoi_(data.cha, 20),
      'Loại đơn vị': chuoi_(data.loai, 50), 'Địa chỉ': chuoi_(data.diaChi, 300), 'Số điện thoại': chuoi_(data.sdt, 30),
      'Email': chuoi_(data.email, 100), 'Trạng thái': data.trangThai || 'Hoạt động', 'Ghi chú': chuoi_(data.ghiChu, 500)
    };
    if (data.ma) {
      const r = capNhatDong_('DON_VI', data.ma, obj);
      ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Cập nhật đơn vị', 'Đơn vị', data.ma, ten);
      return r;
    }
    obj['Ngày tạo'] = new Date(); obj['Người tạo'] = u['Mã người dùng'];
    const r = themDong_('DON_VI', obj);
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Tạo đơn vị', 'Đơn vị', r['Mã đơn vị'], ten);
    return r;
  });
}
