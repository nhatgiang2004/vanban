/**
 * VNPOST REPORT AI v1.0 - WordService.gs
 * Xuất báo cáo DOCX theo MẪU WORD do quản trị viên cấu hình (không để AI tự tạo thể thức).
 * Mẫu là một Google Docs có các trường {{...}}. Lần đầu xuất sẽ tự tạo mẫu mặc định
 * trong thư mục 04_MAU_WORD; ADMIN có thể mở mẫu đó để chỉnh thể thức.
 *
 * Trường trong mẫu: {{TEN_CO_QUAN_CAP_TREN}} {{TEN_DON_VI}} {{SO_KY_HIEU}} {{DIA_DANH_NGAY}}
 * {{TEN_BAO_CAO}} {{CAN_CU}} {{NOI_DUNG}} {{NOI_NHAN}} {{CHUC_DANH_KY}} {{NGUOI_KY}}
 * Không tự tạo chữ ký hoặc con dấu.
 */

function layMauMacDinh_() {
  const mau = docBang_('MAU_WORD').filter(function (m) { return laDung_(m['Mẫu mặc định']) && m['Trạng thái'] === 'Hoạt động' && m['Mã tệp mẫu trên Drive']; })[0];
  if (mau) {
    try { DriveApp.getFileById(mau['Mã tệp mẫu trên Drive']); return mau['Mã tệp mẫu trên Drive']; } catch (e) {}
  }
  return taoMauWordMacDinh();
}

/** Tạo mẫu Word mặc định (Google Docs) và đăng ký vào Sheet MAU_WORD. Có thể chạy trong trình soạn thảo. */
function taoMauWordMacDinh() {
  const doc = DocumentApp.create('MAU_BAO_CAO_MAC_DINH');
  const body = doc.getBody();
  body.setMarginTop(56.7).setMarginBottom(56.7).setMarginLeft(85).setMarginRight(56.7);
  const style = {};
  style[DocumentApp.Attribute.FONT_FAMILY] = 'Times New Roman';
  style[DocumentApp.Attribute.FONT_SIZE] = 13;
  body.setAttributes(style);
  body.clear();

  const tb = body.appendTable([
    ['{{TEN_CO_QUAN_CAP_TREN}}\n{{TEN_DON_VI}}\n―――――\nSố: {{SO_KY_HIEU}}',
     'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM\nĐộc lập - Tự do - Hạnh phúc\n―――――――――――――\n{{DIA_DANH_NGAY}}']
  ]);
  tb.setBorderWidth(0);
  tb.setColumnWidth(0, 200);
  for (let c = 0; c < 2; c++) {
    const cell = tb.getCell(0, c);
    for (let p = 0; p < cell.getNumChildren(); p++) {
      const para = cell.getChild(p).asParagraph();
      para.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    }
    const text = cell.editAsText();
    text.setFontSize(12).setBold(true);
  }
  body.appendParagraph('');
  body.appendParagraph('BÁO CÁO').setAlignment(DocumentApp.HorizontalAlignment.CENTER).editAsText().setBold(true).setFontSize(14);
  body.appendParagraph('{{TEN_BAO_CAO}}').setAlignment(DocumentApp.HorizontalAlignment.CENTER).editAsText().setBold(true).setFontSize(14);
  body.appendParagraph('');
  body.appendParagraph('{{CAN_CU}}').setAlignment(DocumentApp.HorizontalAlignment.JUSTIFIED).setIndentFirstLine(35.4).editAsText().setBold(false).setFontSize(14);
  body.appendParagraph('{{NOI_DUNG}}').editAsText().setBold(false).setFontSize(14);
  body.appendParagraph('');
  const ky = body.appendTable([['Nơi nhận:\n{{NOI_NHAN}}', '{{CHUC_DANH_KY}}\n\n\n\n\n{{NGUOI_KY}}']]);
  ky.setBorderWidth(0);
  ky.getCell(0, 0).editAsText().setFontSize(11).setBold(false);
  ky.getCell(0, 0).getChild(0).asParagraph().editAsText().setBold(true).setItalic(true).setFontSize(12);
  const c1 = ky.getCell(0, 1);
  for (let p = 0; p < c1.getNumChildren(); p++) c1.getChild(p).asParagraph().setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  c1.editAsText().setBold(true).setFontSize(14);
  doc.saveAndClose();

  const f = DriveApp.getFileById(doc.getId());
  f.moveTo(thuMuc_(KHOA.TEMPLATE));
  docBang_('MAU_WORD').forEach(function (m) { if (laDung_(m['Mẫu mặc định'])) capNhatDong_('MAU_WORD', m['Mã mẫu Word'], { 'Mẫu mặc định': false }); });
  themDong_('MAU_WORD', {
    'Tên mẫu': 'Mẫu báo cáo mặc định (thể thức hành chính)', 'Loại đơn vị áp dụng': 'Tất cả', 'Mã tệp mẫu trên Drive': doc.getId(),
    'Đường dẫn tệp mẫu': f.getUrl(), 'Mẫu mặc định': true, 'Trạng thái': 'Hoạt động', 'Ngày cập nhật': new Date(), 'Người cập nhật': 'HỆ THỐNG'
  });
  return doc.getId();
}

/** Thay một trường {{...}}; giá trị nhiều dòng được tách thành nhiều đoạn, giữ định dạng của đoạn chứa trường */
function thayTheTruong_(body, khoa, giaTri) {
  const re = khoa.replace(/[{}]/g, '\\$&');
  const dong = giaTri.split('\n');
  let r, vong = 0;
  while ((r = body.findText(re)) && vong++ < 20) {
    const el = r.getElement().asText();
    const toanBo = el.getText();
    if (r.getStartOffset() === 0 && r.getEndOffsetInclusive() === toanBo.length - 1) {
      el.setText(dong[0] || ' ');
    } else {
      el.deleteText(r.getStartOffset(), r.getEndOffsetInclusive());
      if (dong[0]) el.insertText(r.getStartOffset(), dong[0]);
    }
    if (dong.length > 1) {
      const para = el.getParent();
      const vungChua = para.getParent();
      const idx = vungChua.getChildIndex(para);
      for (let i = dong.length - 1; i >= 1; i--) {
        const p = para.copy();
        p.setText(dong[i] || ' ');
        vungChua.insertParagraph(idx + 1, p);
      }
    }
  }
}

function soLaMa_(n) {
  const m = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  m.forEach(function (x) { while (n >= x[0]) { s += x[1]; n -= x[0]; } });
  return s;
}

/** Kiểu xuất cũ: điền vào mẫu Google Docs do ADMIN thiết kế, rồi chuyển sang DOCX */
function xuatTheoMauGoogleDocs_(bc, loai, tenTep) {
    const maBaoCao = bc['Mã báo cáo'];
    const vb = timTheoMa_('VAN_BAN', bc['Mã văn bản']) || {};
    const dv = timTheoMa_('DON_VI', bc['Mã đơn vị']) || {};
    const dvCha = dv['Mã đơn vị cấp trên'] ? (timTheoMa_('DON_VI', dv['Mã đơn vị cấp trên']) || {}) : {};
    const nguoiKy = timTheoMa_('NGUOI_DUNG', bc['Mã lãnh đạo phụ trách']) || {};
    const hsKy = docBang_('NHAN_SU').filter(function (x) { return x['Mã người dùng'] === nguoiKy['Mã người dùng']; })[0] || {};
    const muc = noiDungCuaBaoCao_(maBaoCao);
    const tz = Session.getScriptTimeZone();
    const now = new Date();

    const thayThe = {
      '{{TEN_CO_QUAN_CAP_TREN}}': String(dvCha['Tên đơn vị'] || layCauHinh_('Tên cơ quan cấp trên', CAU_HINH_KHOI_TAO.TEN_CO_QUAN_CAP_TREN)).toUpperCase(),
      '{{TEN_DON_VI}}': String(dv['Tên đơn vị'] || '').toUpperCase(),
      '{{SO_KY_HIEU}}': '        /BC-' + (dv['Mã viết tắt'] || ''),
      '{{DIA_DANH_NGAY}}': layCauHinh_('Địa danh', 'Thanh Hóa') + ', ngày ' + Utilities.formatDate(now, tz, 'dd') + ' tháng ' + Utilities.formatDate(now, tz, 'MM') + ' năm ' + Utilities.formatDate(now, tz, 'yyyy'),
      '{{TEN_BAO_CAO}}': String(bc['Tên báo cáo'] || '') + (bc['Kỳ báo cáo'] ? '\n' + bc['Kỳ báo cáo'] : ''),
      '{{CAN_CU}}': 'Thực hiện Văn bản số ' + (vb['Số văn bản'] || '...') + (vb['Ngày ban hành'] ? ' ngày ' + dinhDangNgay_(vb['Ngày ban hành']) : '') +
        (vb['Cơ quan ban hành'] ? ' của ' + vb['Cơ quan ban hành'] : '') + (vb['Trích yếu'] ? ' về việc ' + String(vb['Trích yếu']).replace(/^v\/v\s*/i, '') : '') +
        ', ' + (dv['Tên đơn vị'] || '') + ' báo cáo như sau:',
      '{{NOI_NHAN}}': '- ' + (vb['Cơ quan ban hành'] || 'Như trên') + ';\n- Lưu: VT.',
      '{{CHUC_DANH_KY}}': String(hsKy['Chức danh ký'] || nguoiKy['Chức vụ'] || 'GIÁM ĐỐC').toUpperCase(),
      '{{NGUOI_KY}}': loai === 'FINAL' ? (nguoiKy['Họ và tên'] || '') : (nguoiKy['Họ và tên'] || '') + '\n(Dự thảo)'
    };

    const mauId = layMauMacDinh_();
    const ban = DriveApp.getFileById(mauId).makeCopy(tenTep, thuMuc_(KHOA.ARCHIVE));
    const doc = DocumentApp.openById(ban.getId());
    const body = doc.getBody();

    // Điền nội dung theo đề cương vào vị trí {{NOI_DUNG}}
    const viTri = body.findText('\\{\\{NOI_DUNG\\}\\}');
    if (viTri) {
      const para = viTri.getElement().getParent();
      let idx = body.getChildIndex(para);
      let soMucCap1 = 0;
      muc.forEach(function (n) {
        const tieuDe = String(n['Tiêu đề mục'] || '');
        const coSo = /^([IVXLC]+|\d+(\.\d+)*)[.)]\s/.test(tieuDe);
        const laMucCon = /^\d+\.\d+/.test(tieuDe);
        if (!laMucCon) soMucCap1++;
        const h = body.insertParagraph(++idx, coSo ? tieuDe : soLaMa_(soMucCap1) + '. ' + tieuDe);
        h.setAlignment(DocumentApp.HorizontalAlignment.JUSTIFIED).setIndentFirstLine(35.4).setSpacingBefore(6);
        h.editAsText().setBold(true).setItalic(laMucCon).setFontSize(14).setFontFamily('Times New Roman');
        let nd = String(n['Nội dung báo cáo'] || '').trim();
        if (n['Số liệu'] !== '' && n['Số liệu'] !== null && nd.indexOf(String(n['Số liệu'])) < 0) {
          nd = (nd ? nd + '\n' : '') + '- Số liệu: ' + n['Số liệu'] + ' ' + (n['Đơn vị tính'] || '') + (n['Nguồn số liệu'] ? ' (nguồn: ' + n['Nguồn số liệu'] + ')' : '');
        }
        (nd || '(Chưa có nội dung)').split(/\n+/).forEach(function (dong) {
          const p = body.insertParagraph(++idx, dong.trim());
          p.setAlignment(DocumentApp.HorizontalAlignment.JUSTIFIED).setIndentFirstLine(35.4).setSpacingAfter(3).setLineSpacing(1.15);
          p.editAsText().setBold(false).setItalic(false).setFontSize(14).setFontFamily('Times New Roman');
        });
      });
      para.removeFromParent();
    }
    Object.keys(thayThe).forEach(function (k) { thayTheTruong_(body, k, String(thayThe[k])); });
    doc.saveAndClose();

    // Xuất DOCX
    const res = UrlFetchApp.fetch('https://docs.google.com/document/d/' + ban.getId() + '/export?format=docx', {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true
    });
    if (res.getResponseCode() !== 200) throw new Error('Không xuất được DOCX (mã ' + res.getResponseCode() + ').');
    const blob = res.getBlob().setName(tenTep + '.docx');
    ban.setTrashed(true);
    return blob;
}

/**
 * Xuất Word. loai = 'DRAFT' (dự thảo) hoặc 'FINAL' (chính thức, chỉ khi đã phê duyệt).
 * tuyChon: thông tin thể thức từ hộp thoại xuất (số, ký hiệu, ngày, trích yếu, người ký, nơi nhận, lề...).
 * Mặc định xuất theo thể thức Nghị định 30/2020/NĐ-CP (TheThucService.gs).
 * Nếu Cấu hình "Kiểu xuất Word" = "Mẫu Google Docs" thì dùng mẫu do ADMIN tự thiết kế.
 */
function generateWord(token, maBaoCao, loai, tuyChon) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', maBaoCao);
    if (!bc) throw new Error('Không tìm thấy báo cáo.');
    canQuyen_(coQuyenXemBaoCao_(u, bc));
    loai = loai === 'FINAL' ? 'FINAL' : 'DRAFT';
    if (loai === 'FINAL') {
      canQuyen_(['APPROVED', 'EXPORTED'].indexOf(bc['Trạng thái']) >= 0, 'Chỉ xuất bản chính thức sau khi báo cáo được phê duyệt.');
      canQuyen_(laAdmin_(u) || (laLanhDao_(u) && bc['Mã đơn vị'] === u['Mã đơn vị']), 'Chỉ lãnh đạo đơn vị hoặc ADMIN được xuất bản chính thức.');
    }
    const tc = Object.assign(thongTinXuat_(bc), tuyChon || {});
    tc.noiNhan = [].concat(tc.noiNhan || []).join('\n').split('\n').map(function (x) { return x.trim(); }).filter(String);
    nhoTuyChonXuat_(maBaoCao, { so: tc.so, kyHieu: tc.kyHieu, trichYeu: tc.trichYeu, canCu: tc.canCu, quyenHan: tc.quyenHan, chucVuCapTren: tc.chucVuCapTren,
      chucVu: tc.chucVu, nguoiKy: tc.nguoiKy, noiNhan: tc.noiNhan, coQuanChuQuan: tc.coQuanChuQuan, coQuanBanHanh: tc.coQuanBanHanh,
      leTren: tc.leTren, leDuoi: tc.leDuoi, leTrai: tc.leTrai, lePhai: tc.lePhai });
    const tenTep = bc['Mã báo cáo'] + '_' + String(bc['Tên báo cáo'] || 'Bao_cao').replace(/[\\/:*?"<>|]/g, '').slice(0, 80) + '_' + (loai === 'FINAL' ? 'CHINH_THUC' : 'DU_THAO');
    let blob;
    if (String(layCauHinh_('Kiểu xuất Word', 'Chuẩn NĐ 30')).indexOf('Google Docs') >= 0) {
      blob = xuatTheoMauGoogleDocs_(bc, loai, tenTep);
    } else {
      if (loai === 'FINAL') {
        const loi = kiemTraTheThuc_(tc, mucXuat_(maBaoCao, true)).filter(function (c) { return c.muc_do === 'Cao'; });
        if (loi.length) throw new Error('Chưa đủ thể thức để xuất bản chính thức: ' + loi.map(function (c) { return c.noi_dung; }).join(' '));
      }
      const gioiHan = function (v, k) { const g = ND30.LE_GIOI_HAN[k]; v = Number(v) || ND30.LE_MAC_DINH[k]; return Math.min(Math.max(v, g[0]), g[1]); };
      const ngayKy = ngay_(tc.ngayKy);
      const so = String(tc.so || '').trim();
      const files = taoDocxND30_({
        coQuanChuQuan: tc.coQuanChuQuan, coQuanBanHanh: tc.coQuanBanHanh,
        soKyHieu: 'Số: ' + (so ? (so.length < 2 ? '0' + so : so) : '        ') + '/' + (tc.kyHieu || 'BC'),
        diaDanhNgay: diaDanhNgay_(tc.diaDanh || 'Thanh Hóa', ngayKy instanceof Date ? ngayKy : null),
        tenLoai: 'BÁO CÁO', trichYeu: tc.trichYeu, canCu: tc.canCu,
        muc: mucXuat_(maBaoCao, tc.chuanHoaTrinhBay !== false),
        quyenHan: tc.quyenHan, chucVuCapTren: tc.chucVuCapTren, chucVu: tc.chucVu, nguoiKy: tc.nguoiKy,
        noiNhan: tc.noiNhan, duThao: loai !== 'FINAL',
        le: { tren: gioiHan(tc.leTren, 'tren'), duoi: gioiHan(tc.leDuoi, 'duoi'), trai: gioiHan(tc.leTrai, 'trai'), phai: gioiHan(tc.lePhai, 'phai') }
      });
      blob = dongGoiDocx_(files, tenTep + '.docx');
    }
    const tepWord = thuMuc_(KHOA.REPORT).createFile(blob);

    const soPhienBan = Number(bc['Phiên bản hiện tại'] || 0);
    themDong_('PHIEN_BAN_BAO_CAO', {
      'Mã báo cáo': maBaoCao, 'Số phiên bản': soPhienBan, 'Loại phiên bản': loai === 'FINAL' ? 'FINAL' : 'DRAFT',
      'Mã tệp Word': tepWord.getId(), 'Đường dẫn tệp Word': tepWord.getUrl(), 'Nội dung chụp tại thời điểm lưu': chupNoiDung_(maBaoCao),
      'Người tạo phiên bản': u['Mã người dùng'], 'Thời điểm tạo': new Date(), 'Ghi chú': 'Xuất Word'
    });
    if (loai === 'FINAL') {
      if (bc['Trạng thái'] !== 'EXPORTED') {
        chuyenTrangThai_(u, bc, 'EXPORTED', 'Xuất Word chính thức', '', { 'Mã tệp Word cuối cùng': tepWord.getId(), 'Đường dẫn tệp Word cuối cùng': tepWord.getUrl() });
      } else {
        capNhatDong_('BAO_CAO', maBaoCao, { 'Mã tệp Word cuối cùng': tepWord.getId(), 'Đường dẫn tệp Word cuối cùng': tepWord.getUrl(), 'Ngày cập nhật': new Date() });
      }
    }
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Xuất Word', 'Báo cáo', maBaoCao, loai);
    return { fileId: tepWord.getId(), ten: tepWord.getName(), base64: Utilities.base64Encode(blob.getBytes()) };
  });
}

/* ===================== CẤU HÌNH (ADMIN) ===================== */

function getSettings(token) {
  return chay_(token, function (u) {
    canQuyen_(laAdmin_(u));
    return { cauHinh: docBang_('CAU_HINH'), mauWord: docBang_('MAU_WORD'), giaoDien: cauHinhGiaoDien_() };
  });
}

function saveSetting(token, ten, giaTri) {
  return chay_(token, function (u) {
    canQuyen_(laAdmin_(u));
    const choPhep = ['Tên hệ thống', 'Tên cơ quan', 'Tên cơ quan cấp trên', 'Địa danh', 'Logo', 'Thời hạn phiên đăng nhập (giờ)', 'Số lần đăng nhập sai tối đa', 'Email thông báo', 'Mô hình AI', 'Mức suy luận AI', 'Kiểu xuất Word', 'Tiêu đề hiển thị', 'Tiêu đề - chữ đậm', 'Tiêu đề - gạch chân', 'Đơn vị hiển thị', 'Đơn vị - chữ đậm', 'Đơn vị - gạch chân', 'Ảnh nền đăng nhập (desktop)', 'Thông báo đăng nhập', 'Ngày cập nhật'];
    canQuyen_(choPhep.indexOf(ten) >= 0, 'Không được sửa cấu hình này từ giao diện.');
    let v = chuoi_(giaTri, 1000);
    if ((ten === 'Logo' || ten === 'Ảnh nền đăng nhập (desktop)') && v && !/^https:\/\//i.test(v)) throw new Error(ten + ' phải là link https.');
    datCauHinh_(ten, v, '', u['Mã người dùng']);
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Cập nhật cấu hình', 'Cấu hình', ten, String(giaTri).slice(0, 100));
    return true;
  });
}

/** Lưu nhiều cấu hình một lần. ds: [[tên, giá trị], ...] */
function saveSettings(token, ds) {
  return chay_(token, function (u) {
    canQuyen_(laAdmin_(u));
    (ds || []).forEach(function (x) {
      const r = saveSetting(token, x[0], x[1]);
      if (r && r.ok === false) throw new Error(r.error);
    });
    return true;
  });
}

function createDefaultTemplate(token) {
  return chay_(token, function (u) {
    canQuyen_(laAdmin_(u));
    const id = taoMauWordMacDinh();
    return { id: id, url: 'https://docs.google.com/document/d/' + id + '/edit' };
  });
}
