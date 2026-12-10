/**
 * VNPOST REPORT AI v1.0 - AssignmentService.gs
 * Giao nhiệm vụ theo từng mục báo cáo, theo dõi tiến độ.
 */

function assignTask(token, d) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', d.maBaoCao);
    if (!bc) throw new Error('Không tìm thấy báo cáo.');
    canQuyen_(laAdmin_(u) || (laLanhDao_(u) && bc['Mã đơn vị'] === u['Mã đơn vị']), 'Chỉ lãnh đạo đơn vị được giao nhiệm vụ.');
    const nguoi = timTheoMa_('NGUOI_DUNG', d.maNguoi);
    if (!nguoi || nguoi['Mã đơn vị'] !== bc['Mã đơn vị'] || nguoi['Trạng thái'] !== 'Hoạt động') throw new Error('Người được giao phải thuộc đơn vị của báo cáo.');
    const dsYeuCau = (d.maYeuCau && d.maYeuCau.length) ? [].concat(d.maYeuCau) : [''];
    const daGiao = docBang_('GIAO_VIEC').filter(function (g) { return g['Mã báo cáo'] === d.maBaoCao && g['Mã người được giao'] === d.maNguoi && g['Trạng thái'] !== 'Đã hủy'; });
    const moi = dsYeuCau.filter(function (y) { return !daGiao.some(function (g) { return g['Mã yêu cầu'] === y; }); }).map(function (y) {
      return {
        'Mã báo cáo': d.maBaoCao, 'Mã yêu cầu': y, 'Mã người được giao': d.maNguoi, 'Mã người giao': u['Mã người dùng'],
        'Nội dung nhiệm vụ': chuoi_(d.noiDung, 2000), 'Mức độ ưu tiên': chuoi_(d.uuTien, 20) || 'Bình thường',
        'Thời hạn': ngay_(d.han) || bc['Hạn hoàn thành'] || '', 'Trạng thái': 'Đã giao'
      };
    });
    themNhieuDong_('GIAO_VIEC', moi);
    if (bc['Trạng thái'] === 'DRAFT') capNhatDong_('BAO_CAO', bc['Mã báo cáo'], { 'Trạng thái': 'IN_PROGRESS', 'Ngày cập nhật': new Date() });
    if (moi.length) {
      guiThongBao_(d.maNguoi, bc['Mã đơn vị'], 'Bạn được giao nhiệm vụ mới', bc['Tên báo cáo'] + ' - ' + moi.length + ' mục', 'GIAO_VIEC', bc['Mã báo cáo']);
      ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Giao nhiệm vụ', 'Báo cáo', bc['Mã báo cáo'], nguoi['Họ và tên'] + ': ' + moi.length + ' mục');
    }
    return { soNhiemVu: moi.length };
  });
}

function getTasks(token) {
  return chay_(token, function (u) {
    const ten = {}, bcs = {};
    docBang_('NGUOI_DUNG').forEach(function (x) { ten[x['Mã người dùng']] = x['Họ và tên']; });
    docBang_('BAO_CAO').forEach(function (b) { bcs[b['Mã báo cáo']] = b; });
    const yc = {};
    docBang_('YEU_CAU').forEach(function (r) { yc[r['Mã yêu cầu']] = r; });
    return docBang_('GIAO_VIEC').filter(function (g) {
      if (g['Trạng thái'] === 'Đã hủy') return false;
      if (g['Mã người được giao'] === u['Mã người dùng']) return true;
      const bc = bcs[g['Mã báo cáo']];
      return bc && (laAdmin_(u) || (laLanhDao_(u) && bc['Mã đơn vị'] === u['Mã đơn vị']));
    }).reverse().map(function (g) {
      const o = Object.assign({}, g);
      const bc = bcs[g['Mã báo cáo']] || {};
      o.tenBaoCao = bc['Tên báo cáo'] || ''; o.trangThaiBaoCao = bc['Trạng thái'] || '';
      o.tenMuc = g['Mã yêu cầu'] ? ((yc[g['Mã yêu cầu']] || {})['Tên nội dung yêu cầu'] || '') : 'Toàn bộ báo cáo';
      o.tenNguoiDuocGiao = ten[g['Mã người được giao']] || ''; o.tenNguoiGiao = ten[g['Mã người giao']] || '';
      o.cuaToi = g['Mã người được giao'] === u['Mã người dùng'];
      return o;
    });
  });
}

function updateTaskStatus(token, ma, trangThai) {
  return chay_(token, function (u) {
    const g = timTheoMa_('GIAO_VIEC', ma);
    if (!g) throw new Error('Không tìm thấy nhiệm vụ.');
    const bc = timTheoMa_('BAO_CAO', g['Mã báo cáo']) || {};
    const laNguoiGiao = laAdmin_(u) || (laLanhDao_(u) && bc['Mã đơn vị'] === u['Mã đơn vị']);
    canQuyen_(g['Mã người được giao'] === u['Mã người dùng'] || laNguoiGiao);
    if (['Đang thực hiện', 'Đã hoàn thành', 'Đã hủy'].indexOf(trangThai) < 0) throw new Error('Trạng thái không hợp lệ.');
    if (trangThai === 'Đã hủy' && !laNguoiGiao) throw new Error('Chỉ lãnh đạo được hủy nhiệm vụ.');
    capNhatDong_('GIAO_VIEC', ma, { 'Trạng thái': trangThai, 'Ngày hoàn thành': trangThai === 'Đã hoàn thành' ? new Date() : '' });
    if (trangThai === 'Đã hoàn thành') guiThongBao_(g['Mã người giao'], bc['Mã đơn vị'], 'Nhiệm vụ đã hoàn thành', u['Họ và tên'] + ' đã hoàn thành nhiệm vụ ' + ma, 'GIAO_VIEC', g['Mã báo cáo']);
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Cập nhật nhiệm vụ', 'Nhiệm vụ', ma, trangThai);
    return true;
  });
}
