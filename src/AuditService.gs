/**
 * VNPOST REPORT AI v1.0 - AuditService.gs + NotificationService
 * Nhật ký hoạt động và thông báo trong ứng dụng.
 */

function ghiNhatKy_(maNguoiDung, maDonVi, hanhDong, loai, maDoiTuong, chiTiet) {
  try {
    themDong_('NHAT_KY', {
      'Mã người dùng': maNguoiDung || '', 'Mã đơn vị': maDonVi || '', 'Hành động': hanhDong,
      'Loại đối tượng': loai || '', 'Mã đối tượng': maDoiTuong || '', 'Nội dung chi tiết': chuoi_(chiTiet, 2000),
      'Thời điểm thực hiện': new Date()
    });
  } catch (e) { console.error('Không ghi được nhật ký: ' + e.message); }
}

function guiThongBao_(maNguoiNhan, maDonVi, tieuDe, noiDung, loai, maDoiTuong) {
  if (!maNguoiNhan) return;
  try {
    themDong_('THONG_BAO', {
      'Mã người nhận': maNguoiNhan, 'Mã đơn vị': maDonVi || '', 'Tiêu đề': tieuDe, 'Nội dung': chuoi_(noiDung, 1000),
      'Loại thông báo': loai || '', 'Mã đối tượng liên quan': maDoiTuong || '', 'Đã đọc': false, 'Thời điểm tạo': new Date()
    });
  } catch (e) { console.error('Không gửi được thông báo: ' + e.message); }
}

/** Gửi thông báo cho toàn bộ lãnh đạo của đơn vị */
function thongBaoLanhDao_(maDonVi, tieuDe, noiDung, loai, maDoiTuong) {
  docBang_('NGUOI_DUNG').filter(function (x) {
    return x['Mã đơn vị'] === maDonVi && x['Vai trò'] === VAI_TRO.LANH_DAO && x['Trạng thái'] === 'Hoạt động';
  }).forEach(function (x) { guiThongBao_(x['Mã người dùng'], maDonVi, tieuDe, noiDung, loai, maDoiTuong); });
}

function getNotifications(token) {
  return chay_(token, function (u) {
    return docBang_('THONG_BAO').filter(function (t) { return t['Mã người nhận'] === u['Mã người dùng']; })
      .reverse().slice(0, 30);
  });
}

function markNotificationsRead(token) {
  return chay_(token, function (u) {
    docBang_('THONG_BAO').filter(function (t) { return t['Mã người nhận'] === u['Mã người dùng'] && !laDung_(t['Đã đọc']); })
      .forEach(function (t) { capNhatDong_('THONG_BAO', t['Mã thông báo'], { 'Đã đọc': true, 'Thời điểm đọc': new Date() }); });
    return true;
  });
}

function getAuditLogs(token, trang) {
  return chay_(token, function (u) {
    canQuyen_(laAdmin_(u));
    const all = docBang_('NHAT_KY').reverse();
    const p = Math.max(Number(trang) || 1, 1), size = 50;
    return { tong: all.length, trang: p, dong: all.slice((p - 1) * size, p * size) };
  });
}

/** Nhắc hạn: có thể gắn trình kích hoạt theo thời gian (hằng ngày) cho hàm này */
function nhacHanHangNgay() {
  const homNay = new Date(); homNay.setHours(0, 0, 0, 0);
  const sau3Ngay = new Date(homNay.getTime() + 3 * 86400000);
  docBang_('GIAO_VIEC').forEach(function (g) {
    if (['Đã hoàn thành', 'Đã hủy'].indexOf(g['Trạng thái']) >= 0) return;
    const han = g['Thời hạn'];
    if (han instanceof Date && han <= sau3Ngay) {
      guiThongBao_(g['Mã người được giao'], '', 'Nhắc hạn nhiệm vụ', 'Nhiệm vụ ' + g['Mã nhiệm vụ'] + ' (báo cáo ' + g['Mã báo cáo'] + ') đến hạn ngày ' + dinhDangNgay_(han), 'NHAC_HAN', g['Mã báo cáo']);
    }
  });
}
