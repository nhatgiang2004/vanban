/**
 * VNPOST REPORT AI v1.0 - ApprovalService.gs
 * Luồng: NHÂN VIÊN LẬP -> GỬI LÃNH ĐẠO -> KIỂM TRA -> PHÊ DUYỆT -> XUẤT WORD.
 * Không cho phép tự phê duyệt báo cáo do chính mình lập.
 */

function chuyenTrangThai_(u, bc, moi, hanhDong, yKien, patchThem) {
  const cu = bc['Trạng thái'];
  const patch = Object.assign({ 'Trạng thái': moi, 'Ngày cập nhật': new Date() }, patchThem || {});
  capNhatDong_('BAO_CAO', bc['Mã báo cáo'], patch);
  themDong_('DUYET_BAO_CAO', {
    'Mã báo cáo': bc['Mã báo cáo'], 'Mã người duyệt': u['Mã người dùng'], 'Hành động': hanhDong,
    'Ý kiến xử lý': chuoi_(yKien, 3000), 'Trạng thái trước': cu, 'Trạng thái sau': moi, 'Ngày thực hiện': new Date()
  });
  ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], hanhDong, 'Báo cáo', bc['Mã báo cáo'], (TRANG_THAI_BC[cu] || cu) + ' -> ' + (TRANG_THAI_BC[moi] || moi));
}

function nguoiLienQuan_(bc) {
  const ds = [bc['Người lập']];
  docBang_('GIAO_VIEC').forEach(function (g) { if (g['Mã báo cáo'] === bc['Mã báo cáo'] && g['Trạng thái'] !== 'Đã hủy') ds.push(g['Mã người được giao']); });
  return ds.filter(function (x, i) { return x && ds.indexOf(x) === i; });
}

/** Chụp toàn bộ nội dung báo cáo để lưu lịch sử phiên bản */
function chupNoiDung_(maBaoCao) {
  const s = JSON.stringify(noiDungCuaBaoCao_(maBaoCao).map(function (n) {
    return { muc: n['Tiêu đề mục'], noiDung: n['Nội dung báo cáo'], soLieu: n['Số liệu'], dvt: n['Đơn vị tính'], nguon: n['Nguồn số liệu'] };
  }));
  return s.length > 49000 ? s.slice(0, 49000) : s;
}

function submitReport(token, ma, ghiChu) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', ma);
    if (!bc) throw new Error('Không tìm thấy báo cáo.');
    canQuyen_(coQuyenXemBaoCao_(u, bc));
    canQuyen_(TRANG_THAI_DUOC_SUA.indexOf(bc['Trạng thái']) >= 0, 'Báo cáo không ở trạng thái có thể gửi duyệt.');
    canQuyen_(laAdmin_(u) || laLanhDao_(u) || bc['Người lập'] === u['Mã người dùng'] || nhiemVuCuaToi_(u, ma).length > 0);
    const trong = noiDungCuaBaoCao_(ma).filter(function (n) { return !String(n['Nội dung báo cáo'] || '').trim(); });
    if (trong.length) throw new Error('Còn ' + trong.length + ' mục chưa có nội dung: ' + trong.slice(0, 3).map(function (n) { return n['Tiêu đề mục']; }).join('; '));
    chuyenTrangThai_(u, bc, 'SUBMITTED', 'Gửi duyệt', ghiChu, { 'Ngày gửi duyệt': new Date() });
    nhiemVuCuaToi_(u, ma).forEach(function (g) { if (g['Trạng thái'] !== 'Đã hoàn thành') capNhatDong_('GIAO_VIEC', g['Mã nhiệm vụ'], { 'Trạng thái': 'Đã hoàn thành', 'Ngày hoàn thành': new Date() }); });
    thongBaoLanhDao_(bc['Mã đơn vị'], 'Báo cáo chờ duyệt', bc['Tên báo cáo'] + ' (' + ma + ')', 'CHO_DUYET', ma);
    return true;
  });
}

function requestRevision(token, ma, yKien) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', ma);
    canQuyen_(bc && coQuyenDuyet_(u, bc) && bc['Trạng thái'] === 'SUBMITTED', 'Không thể yêu cầu chỉnh sửa báo cáo này.');
    if (!String(yKien || '').trim()) throw new Error('Vui lòng nhập nội dung yêu cầu chỉnh sửa.');
    chuyenTrangThai_(u, bc, 'REVISION', 'Yêu cầu chỉnh sửa', yKien);
    nguoiLienQuan_(bc).forEach(function (id) { guiThongBao_(id, bc['Mã đơn vị'], 'Báo cáo cần chỉnh sửa', String(yKien).slice(0, 300), 'CAN_SUA', ma); });
    return true;
  });
}

function approveReport(token, ma, yKien) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', ma);
    canQuyen_(bc && bc['Trạng thái'] === 'SUBMITTED', 'Báo cáo không ở trạng thái chờ duyệt.');
    canQuyen_(coQuyenDuyet_(u, bc), 'Bạn không có quyền phê duyệt báo cáo này (không tự phê duyệt báo cáo do chính mình gửi duyệt).');
    const phienBan = Number(bc['Phiên bản hiện tại'] || 0) + 1;
    chuyenTrangThai_(u, bc, 'APPROVED', 'Phê duyệt', yKien, { 'Người phê duyệt': u['Mã người dùng'], 'Ngày phê duyệt': new Date(), 'Phiên bản hiện tại': phienBan });
    themDong_('PHIEN_BAN_BAO_CAO', {
      'Mã báo cáo': ma, 'Số phiên bản': phienBan, 'Loại phiên bản': 'APPROVED', 'Nội dung chụp tại thời điểm lưu': chupNoiDung_(ma),
      'Người tạo phiên bản': u['Mã người dùng'], 'Thời điểm tạo': new Date(), 'Ghi chú': chuoi_(yKien, 500)
    });
    nguoiLienQuan_(bc).forEach(function (id) { guiThongBao_(id, bc['Mã đơn vị'], 'Báo cáo đã được phê duyệt', bc['Tên báo cáo'], 'DA_DUYET', ma); });
    return true;
  });
}

function reopenReport(token, ma, lyDo) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', ma);
    canQuyen_(bc && coQuyenDuyet_(u, bc) && ['APPROVED', 'EXPORTED'].indexOf(bc['Trạng thái']) >= 0, 'Không thể mở lại báo cáo này.');
    if (!String(lyDo || '').trim()) throw new Error('Vui lòng nhập lý do mở lại.');
    chuyenTrangThai_(u, bc, 'REOPENED', 'Mở lại báo cáo', lyDo);
    nguoiLienQuan_(bc).forEach(function (id) { guiThongBao_(id, bc['Mã đơn vị'], 'Báo cáo được mở lại để chỉnh sửa', String(lyDo).slice(0, 300), 'MO_LAI', ma); });
    return true;
  });
}

function cancelReport(token, ma, lyDo) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', ma);
    canQuyen_(bc && (laAdmin_(u) || (laLanhDao_(u) && bc['Mã đơn vị'] === u['Mã đơn vị'])) && ['EXPORTED', 'CANCELLED'].indexOf(bc['Trạng thái']) < 0);
    chuyenTrangThai_(u, bc, 'CANCELLED', 'Hủy báo cáo', lyDo);
    return true;
  });
}

function getReportHistory(token, ma) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', ma);
    canQuyen_(bc && coQuyenXemBaoCao_(u, bc));
    return docBang_('DUYET_BAO_CAO').filter(function (x) { return x['Mã báo cáo'] === ma; });
  });
}
