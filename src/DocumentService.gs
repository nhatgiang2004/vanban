/**
 * VNPOST REPORT AI v1.0 - DocumentService.gs + DriveService
 * Văn bản cấp trên, đề cương (YEU_CAU), tải tệp lên/xuống Drive.
 * Tệp trên Drive KHÔNG chia sẻ công khai; người dùng tải qua hàm có kiểm tra quyền.
 */

/* ===================== DRIVE ===================== */

function luuTep_(file, khoaThuMuc, tenMoi) {
  if (!file || !file.base64) throw new Error('Chưa chọn tệp.');
  const mime = file.mimeType || '';
  if (!LOAI_TEP_CHO_PHEP[mime]) throw new Error('Chỉ hỗ trợ tệp PDF, DOCX, DOC, JPG, PNG.');
  const bytes = Utilities.base64Decode(file.base64);
  if (bytes.length > GIOI_HAN_TEP_MB * 1024 * 1024) throw new Error('Tệp vượt quá ' + GIOI_HAN_TEP_MB + ' MB.');
  const blob = Utilities.newBlob(bytes, mime, tenMoi || file.name);
  const f = thuMuc_(khoaThuMuc).createFile(blob);
  return { id: f.getId(), url: f.getUrl(), ten: f.getName(), loai: LOAI_TEP_CHO_PHEP[mime] };
}

/** Tải tệp (văn bản gốc, minh chứng, báo cáo Word) sau khi kiểm tra quyền */
function downloadFile(token, fileId) {
  return chay_(token, function (u) {
    canQuyen_(coQuyenTep_(u, fileId), 'Bạn không có quyền tải tệp này.');
    const f = DriveApp.getFileById(fileId);
    const b = f.getBlob();
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Tải tệp', 'Tệp', fileId, f.getName());
    return { ten: f.getName(), mimeType: b.getContentType(), base64: Utilities.base64Encode(b.getBytes()) };
  });
}

function coQuyenTep_(u, fileId) {
  const vb = docBang_('VAN_BAN').filter(function (x) { return x['Mã tệp văn bản gốc'] === fileId; })[0];
  if (vb) return coQuyenXemVanBan_(u, vb);
  const mc = docBang_('MINH_CHUNG').filter(function (x) { return x['Mã tệp trên Drive'] === fileId; })[0];
  const bcs = docBang_('BAO_CAO');
  if (mc) { const bc = bcs.filter(function (x) { return x['Mã báo cáo'] === mc['Mã báo cáo']; })[0]; return !!bc && coQuyenXemBaoCao_(u, bc); }
  const pb = docBang_('PHIEN_BAN_BAO_CAO').filter(function (x) { return x['Mã tệp Word'] === fileId; })[0];
  if (pb) { const bc = bcs.filter(function (x) { return x['Mã báo cáo'] === pb['Mã báo cáo']; })[0]; return !!bc && coQuyenXemBaoCao_(u, bc); }
  return false;
}

/* ===================== VĂN BẢN ===================== */

function donViNhan_(vb) {
  const m = String(vb['Ghi chú'] || '').match(/DON_VI_NHAN:([A-Z0-9,]*)/);
  return m && m[1] ? m[1].split(',') : [];
}

function ghiChuVoiDonViNhan_(ghiChuCu, ds) {
  const goc = String(ghiChuCu || '').replace(/\s*DON_VI_NHAN:[A-Z0-9,]*/, '').trim();
  return (goc ? goc + ' ' : '') + 'DON_VI_NHAN:' + ds.join(',');
}

function coQuyenXemVanBan_(u, vb) {
  if (laAdmin_(u)) return true;
  const nguoiTai = timTheoMa_('NGUOI_DUNG', vb['Người tải lên']);
  if (nguoiTai && nguoiTai['Mã đơn vị'] === u['Mã đơn vị']) return true;
  if (donViNhan_(vb).indexOf(u['Mã đơn vị']) >= 0) return true;
  return docBang_('BAO_CAO').some(function (b) { return b['Mã văn bản'] === vb['Mã văn bản'] && b['Mã đơn vị'] === u['Mã đơn vị']; });
}

function coQuyenSuaVanBan_(u, vb) {
  if (laAdmin_(u)) return true;
  if (vb['Người tải lên'] === u['Mã người dùng']) return true;
  const nguoiTai = timTheoMa_('NGUOI_DUNG', vb['Người tải lên']);
  return laLanhDao_(u) && nguoiTai && nguoiTai['Mã đơn vị'] === u['Mã đơn vị'];
}

function getDocuments(token, loc) {
  return chay_(token, function (u) {
    loc = loc || {};
    const q = String(loc.q || '').toLowerCase();
    const nguoiDung = {};
    docBang_('NGUOI_DUNG').forEach(function (x) { nguoiDung[x['Mã người dùng']] = x; });
    const baoCao = docBang_('BAO_CAO');
    return docBang_('VAN_BAN').filter(function (vb) {
      if (vb['Trạng thái văn bản'] === 'Đã hủy' && !laAdmin_(u)) return false;
      if (!laAdmin_(u)) {
        const nt = nguoiDung[vb['Người tải lên']];
        const ok = (nt && nt['Mã đơn vị'] === u['Mã đơn vị']) || donViNhan_(vb).indexOf(u['Mã đơn vị']) >= 0 ||
          baoCao.some(function (b) { return b['Mã văn bản'] === vb['Mã văn bản'] && b['Mã đơn vị'] === u['Mã đơn vị']; });
        if (!ok) return false;
      }
      if (loc.nam && !(vb['Ngày ban hành'] instanceof Date && String(vb['Ngày ban hành'].getFullYear()) === String(loc.nam))) return false;
      if (q && [vb['Mã văn bản'], vb['Số văn bản'], vb['Trích yếu'], vb['Cơ quan ban hành']].join(' ').toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).reverse().map(function (vb) {
      const o = Object.assign({}, vb);
      o.soBaoCao = baoCao.filter(function (b) { return b['Mã văn bản'] === vb['Mã văn bản']; }).length;
      o.donViNhan = donViNhan_(vb);
      return o;
    });
  });
}

function uploadDocument(token, meta, file) {
  return chay_(token, function (u) {
    meta = meta || {};
    const tep = luuTep_(file, KHOA.DOCUMENT);
    let dvNhan = (meta.donViNhan || []).filter(String);
    if (!laAdmin_(u)) dvNhan = [u['Mã đơn vị']];
    if (!dvNhan.length) dvNhan = [u['Mã đơn vị']];
    const vb = themDong_('VAN_BAN', {
      'Số văn bản': chuoi_(meta.soVanBan, 100), 'Ngày ban hành': ngay_(meta.ngayBanHanh), 'Cơ quan ban hành': chuoi_(meta.coQuan, 200),
      'Trích yếu': chuoi_(meta.trichYeu, 1000), 'Nội dung tóm tắt': '', 'Mã tệp văn bản gốc': tep.id, 'Đường dẫn văn bản gốc': tep.url,
      'Ngày nhận': ngay_(meta.ngayNhan) || new Date(), 'Hạn báo cáo': ngay_(meta.hanBaoCao), 'Người tải lên': u['Mã người dùng'],
      'Ngày tải lên': new Date(), 'Trạng thái phân tích AI': 'Chưa phân tích', 'Trạng thái văn bản': 'Mới tiếp nhận',
      'Ghi chú': ghiChuVoiDonViNhan_('', dvNhan)
    });
    DriveApp.getFileById(tep.id).setName(vb['Mã văn bản'] + '_' + tep.ten);
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Tải văn bản lên', 'Văn bản', vb['Mã văn bản'], tep.ten);
    return vb;
  });
}

function updateDocument(token, ma, meta) {
  return chay_(token, function (u) {
    const vb = timTheoMa_('VAN_BAN', ma);
    if (!vb) throw new Error('Không tìm thấy văn bản.');
    canQuyen_(coQuyenSuaVanBan_(u, vb));
    const patch = {
      'Số văn bản': chuoi_(meta.soVanBan, 100), 'Ngày ban hành': ngay_(meta.ngayBanHanh), 'Cơ quan ban hành': chuoi_(meta.coQuan, 200),
      'Trích yếu': chuoi_(meta.trichYeu, 1000), 'Nội dung tóm tắt': chuoi_(meta.tomTat, 5000), 'Hạn báo cáo': ngay_(meta.hanBaoCao)
    };
    if (laAdmin_(u) && meta.donViNhan && meta.donViNhan.length) patch['Ghi chú'] = ghiChuVoiDonViNhan_(vb['Ghi chú'], meta.donViNhan);
    if (meta.trangThai) patch['Trạng thái văn bản'] = chuoi_(meta.trangThai, 50);
    capNhatDong_('VAN_BAN', ma, patch);
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Cập nhật văn bản', 'Văn bản', ma, '');
    return true;
  });
}

function yeuCauCuaVanBan_(maVanBan) {
  return docBang_('YEU_CAU').filter(function (r) { return r['Mã văn bản'] === maVanBan && r['Trạng thái'] !== 'Đã loại bỏ'; })
    .sort(function (a, b) { return Number(a['Thứ tự hiển thị'] || 0) - Number(b['Thứ tự hiển thị'] || 0); });
}

function getDocumentDetail(token, ma) {
  return chay_(token, function (u) {
    const vb = timTheoMa_('VAN_BAN', ma);
    if (!vb) throw new Error('Không tìm thấy văn bản.');
    canQuyen_(coQuyenXemVanBan_(u, vb), 'Bạn không có quyền xem văn bản này.');
    const dv = {};
    docBang_('DON_VI').forEach(function (x) { dv[x['Mã đơn vị']] = x['Tên đơn vị']; });
    const baoCao = docBang_('BAO_CAO').filter(function (b) { return b['Mã văn bản'] === ma && coQuyenXemBaoCao_(u, b); })
      .map(function (b) { const o = Object.assign({}, b); o.tenDonVi = dv[b['Mã đơn vị']] || ''; return o; });
    return {
      vanBan: vb, yeuCau: yeuCauCuaVanBan_(ma), baoCao: baoCao,
      donViNhan: donViNhan_(vb).map(function (m) { return { ma: m, ten: dv[m] || m }; }),
      quyenSua: coQuyenSuaVanBan_(u, vb), quyenTaoBaoCao: true
    };
  });
}

/** Lưu đề cương sau khi lãnh đạo/ADMIN chỉnh sửa. list: [{ma, soThuTu, ten, noiDung, duLieu, deCuong, batBuoc, xoa}] */
function saveRequirements(token, maVanBan, list) {
  return chay_(token, function (u) {
    const vb = timTheoMa_('VAN_BAN', maVanBan);
    if (!vb) throw new Error('Không tìm thấy văn bản.');
    canQuyen_((laAdmin_(u) || laLanhDao_(u)) && coQuyenXemVanBan_(u, vb), 'Chỉ lãnh đạo hoặc ADMIN được chỉnh sửa đề cương.');
    const moi = [];
    (list || []).forEach(function (r, i) {
      const obj = {
        'Số thứ tự': chuoi_(r.soThuTu, 20), 'Tên nội dung yêu cầu': chuoi_(r.ten, 500),
        'Nội dung yêu cầu nguyên văn': chuoi_(r.noiDung, 5000), 'Dữ liệu cần cung cấp': chuoi_(r.duLieu, 2000),
        'Đề cương gợi ý': chuoi_(r.deCuong, 5000), 'Bắt buộc thực hiện': r.batBuoc !== false, 'Thứ tự hiển thị': i + 1
      };
      if (r.ma) {
        if (r.xoa) obj['Trạng thái'] = 'Đã loại bỏ';
        capNhatDong_('YEU_CAU', r.ma, obj);
      } else if (!r.xoa && obj['Tên nội dung yêu cầu']) {
        obj['Mã văn bản'] = maVanBan; obj['Trạng thái'] = 'Người dùng bổ sung';
        moi.push(obj);
      }
    });
    themNhieuDong_('YEU_CAU', moi);
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Chỉnh sửa đề cương', 'Văn bản', maVanBan, (list || []).length + ' mục');
    return yeuCauCuaVanBan_(maVanBan);
  });
}

/** Lãnh đạo xác nhận đề cương trước khi phát hành báo cáo */
function confirmOutline(token, maVanBan) {
  return chay_(token, function (u) {
    const vb = timTheoMa_('VAN_BAN', maVanBan);
    canQuyen_(vb && (laAdmin_(u) || laLanhDao_(u)) && coQuyenXemVanBan_(u, vb));
    yeuCauCuaVanBan_(maVanBan).forEach(function (r) {
      capNhatDong_('YEU_CAU', r['Mã yêu cầu'], { 'Trạng thái': 'Đã xác nhận', 'Người xác nhận': u['Mã người dùng'], 'Ngày xác nhận': new Date() });
    });
    capNhatDong_('VAN_BAN', maVanBan, { 'Trạng thái văn bản': 'Đã xác nhận đề cương' });
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Xác nhận đề cương', 'Văn bản', maVanBan, '');
    return true;
  });
}
