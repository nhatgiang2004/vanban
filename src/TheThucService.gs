/**
 * VNPOST REPORT AI v1.0 - TheThucService.gs
 * CHUẨN HÓA VĂN BẢN THEO QUY ĐỊNH NHÀ NƯỚC
 * Căn cứ: Nghị định 30/2020/NĐ-CP về công tác văn thư, Phụ lục I (thể thức, kỹ thuật trình bày văn bản hành chính).
 *
 * 1) Bộ tạo tệp DOCX đúng thể thức (tự sinh mã OOXML, không phụ thuộc Google Docs):
 *    - Khổ A4; lề trên 20 mm, dưới 20 mm, trái 30 mm, phải 15 mm (có thể cấu hình trong khoảng cho phép).
 *    - Phông Times New Roman, Unicode dựng sẵn (TCVN 6909:2001), màu đen.
 *    - Ô 1: tên cơ quan chủ quản (in hoa, đứng, cỡ 13), tên cơ quan ban hành (in hoa, đậm, cỡ 13), đường kẻ ngắn.
 *    - Ô 2: Quốc hiệu (in hoa, đậm, cỡ 12-13), Tiêu ngữ (đậm, cỡ 13-14), đường kẻ dài bằng dòng chữ.
 *    - Số, ký hiệu "Số: .../BC-..." cùng hàng với địa danh, ngày tháng (nghiêng, cỡ 14, thêm số 0 cho ngày < 10, tháng 1, 2).
 *    - Tên loại "BÁO CÁO" (in hoa, đậm, cỡ 14), trích yếu (đậm, cỡ 14), đường kẻ dưới trích yếu.
 *    - Nội dung cỡ 14, canh đều hai lề, lùi đầu dòng 1,27 cm, cách đoạn 6 pt, giãn dòng 1,15.
 *    - Mục cấp 1 số La Mã, tiêu đề in hoa đậm; mục cấp 2 số Ả Rập, đậm.
 *    - Quyền hạn, chức vụ người ký in hoa đậm; họ tên đậm; không tạo chữ ký, con dấu.
 *    - "Nơi nhận:" nghiêng đậm cỡ 12; danh sách cỡ 11, mỗi dòng bắt đầu "-", kết thúc ";", dòng cuối "- Lưu: VT, ...".
 *    - Số trang cỡ 14, giữa đầu trang, không hiển thị ở trang thứ nhất.
 * 2) Chuẩn hóa trình bày nội dung (quy tắc, không dùng AI) và chuẩn hóa văn phong hành chính bằng AI.
 * 3) Kiểm tra thể thức trước khi xuất.
 */

const ND30 = {
  KHO_GIAY: { w: 11906, h: 16838 },     // A4, đơn vị twip (1/20 pt)
  MM: 56.7,                              // 1 mm = 56,7 twip
  LE_MAC_DINH: { tren: 20, duoi: 20, trai: 30, phai: 15 },
  LE_GIOI_HAN: { tren: [20, 25], duoi: [20, 25], trai: [30, 35], phai: [15, 20] }
};

/* ===================== CHUẨN HÓA TRÌNH BÀY NỘI DUNG (QUY TẮC) ===================== */

/** Chuẩn hóa trình bày một đoạn nội dung: Unicode dựng sẵn, khoảng trắng, dấu câu, gạch đầu dòng. Không đổi từ ngữ, số liệu. */
function chuanHoaTrinhBay_(text) {
  let s = String(text || '');
  if (s.normalize) s = s.normalize('NFC');                 // Unicode dựng sẵn TCVN 6909:2001
  s = s.replace(/\r\n?/g, '\n').replace(/ /g, ' ').replace(/[​-‍﻿]/g, '');
  const dong = s.split('\n').map(function (d) {
    let x = d.replace(/\t/g, ' ').replace(/ {2,}/g, ' ').trim();
    if (!x) return '';
    // Gạch đầu dòng thống nhất "- " (cấp 1) và "+ " (cấp 2)
    x = x.replace(/^[•●▪■◦*–—]\s*/, '- ').replace(/^-(?=\S)(?!\d)/, '- ').replace(/^\+(?=\S)(?!\d)/, '+ ');
    // Bỏ khoảng trắng trước dấu câu, thêm khoảng trắng sau dấu câu khi liền chữ
    x = x.replace(/\s+([,.;:!?)\]])/g, '$1').replace(/([(\[])\s+/g, '$1');
    x = x.replace(/([,;:!?])(?=[A-Za-zÀ-ỹ])/g, '$1 ');
    x = x.replace(/\.(?=[A-ZÀ-Ỹ][a-zà-ỹ])/g, '. ');
    x = x.replace(/\.{4,}/g, '...');
    // Viết hoa chữ đầu đoạn văn (không áp dụng cho dòng gạch đầu dòng)
    if (!/^[-+]\s/.test(x)) x = x.charAt(0).toLocaleUpperCase('vi') + x.slice(1);
    return x;
  });
  // Bỏ dòng trống liên tiếp
  return dong.filter(function (d, i) { return d !== '' || (i > 0 && dong[i - 1] !== ''); }).join('\n').trim();
}

/** Lấy danh sách số trong văn bản để đối chiếu số liệu trước/sau chuẩn hóa */
function cacSo_(text) {
  return (String(text || '').match(/\d+([.,]\d+)*/g) || []).map(function (x) { return x.replace(/[.,]/g, ''); }).sort();
}

function soLieuGiuNguyen_(cu, moi) {
  const a = cacSo_(cu), b = cacSo_(moi);
  const thieu = a.filter(function (x) { const i = b.indexOf(x); if (i >= 0) { b.splice(i, 1); return false; } return true; });
  return { ok: thieu.length === 0 && b.length === 0, thieu: thieu, them: b };
}

/** Định dạng số theo cách viết Việt Nam: phân cách hàng nghìn bằng dấu chấm, thập phân bằng dấu phẩy */
function soVN_(v) {
  if (v === '' || v === null || v === undefined) return '';
  if (typeof v !== 'number') { const n = Number(String(v).replace(',', '.')); if (isNaN(n) || /[^\d.,\-]/.test(String(v))) return String(v); v = n; }
  const am = v < 0; v = Math.abs(v);
  const p = String(Math.round(v * 100) / 100).split('.');
  return (am ? '-' : '') + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (p[1] ? ',' + p[1] : '');
}

/** Địa danh, ngày tháng theo NĐ 30: thêm số 0 với ngày < 10 và tháng 1, 2 */
function diaDanhNgay_(diaDanh, d) {
  if (!(d instanceof Date)) return diaDanh + ', ngày      tháng      năm ' + new Date().getFullYear();
  const ngay = d.getDate(), thang = d.getMonth() + 1;
  return diaDanh + ', ngày ' + (ngay < 10 ? '0' + ngay : ngay) + ' tháng ' + (thang <= 2 ? '0' + thang : thang) + ' năm ' + d.getFullYear();
}

function soLaMaND30_(n) {
  const m = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  m.forEach(function (x) { while (n >= x[0]) { s += x[1]; n -= x[0]; } });
  return s;
}

/**
 * Xếp cấp và đánh số lại các mục theo NĐ 30.
 * Mục đánh số dạng "1.1", "2.3" -> cấp 2 (số Ả Rập); các mục còn lại -> cấp 1 (La Mã I, II, III).
 * Vào: [{tieuDe, noiDung}] ; Ra: [{cap, so, ten, noiDung}]
 */
function danhSoMuc_(ds) {
  let c1 = 0, c2 = 0;
  return ds.map(function (m) {
    const goc = String(m.tieuDe || '').trim();
    const laCap2 = /^\d+\.\d+/.test(goc);
    const ten = goc.replace(/^(Phần|Mục)?\s*([IVXLCDM]+|\d+(\.\d+)*)\s*[.)\-–:]?\s+/i, '').trim() || goc;
    if (laCap2 && c1 > 0) { c2++; return { cap: 2, so: c2 + '.', ten: ten, noiDung: m.noiDung }; }
    c1++; c2 = 0;
    return { cap: 1, so: soLaMaND30_(c1) + '.', ten: ten.toLocaleUpperCase('vi'), noiDung: m.noiDung };
  });
}

/* ===================== BỘ TẠO DOCX (OOXML) ===================== */

function xmlEsc_(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

/** Một đoạn văn. o: {can:'center'|'both'|'left'|'right', thut:twip đầu dòng, truoc, sau (pt), dong (240=đơn), traiPhai:[l,r], vienTren:true, giuVoiSau} ; runs: [{t, b, i, sz(pt), hoa}] */
function p_(runs, o) {
  o = o || {};
  let ppr = '';
  if (o.giuVoiSau) ppr += '<w:keepNext/>';
  if (o.vienTren) ppr += '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="000000"/></w:pBdr>';
  ppr += '<w:spacing w:before="' + Math.round((o.truoc || 0) * 20) + '" w:after="' + Math.round((o.sau || 0) * 20) + '" w:line="' + (o.dong || 240) + '" w:lineRule="auto"/>';
  if (o.thut || o.traiPhai) ppr += '<w:ind w:left="' + ((o.traiPhai || [0, 0])[0]) + '" w:right="' + ((o.traiPhai || [0, 0])[1]) + '"' + (o.thut ? ' w:firstLine="' + o.thut + '"' : '') + '/>';
  ppr += '<w:jc w:val="' + (o.can || 'both') + '"/>';
  if (o.cozMin) ppr += '<w:rPr><w:sz w:val="' + o.cozMin * 2 + '"/></w:rPr>';
  const r = (runs || []).map(function (x) {
    if (x.field) {
      const rp = '<w:rPr><w:sz w:val="' + (x.sz || 14) * 2 + '"/></w:rPr>';
      return '<w:r>' + rp + '<w:fldChar w:fldCharType="begin"/></w:r><w:r>' + rp + '<w:instrText xml:space="preserve"> ' + x.field + ' </w:instrText></w:r><w:r>' + rp + '<w:fldChar w:fldCharType="separate"/></w:r><w:r>' + rp + '<w:t>2</w:t></w:r><w:r>' + rp + '<w:fldChar w:fldCharType="end"/></w:r>';
    }
    let rpr = '';
    if (x.b) rpr += '<w:b/><w:bCs/>';
    if (x.i) rpr += '<w:i/><w:iCs/>';
    rpr += '<w:sz w:val="' + (x.sz || 14) * 2 + '"/><w:szCs w:val="' + (x.sz || 14) * 2 + '"/>';
    const t = x.hoa ? String(x.t).toLocaleUpperCase('vi') : String(x.t);
    return t.split('\n').map(function (seg, i) {
      return '<w:r><w:rPr>' + rpr + '</w:rPr>' + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + xmlEsc_(seg) + '</w:t></w:r>';
    }).join('');
  }).join('');
  return '<w:p><w:pPr>' + ppr + '</w:pPr>' + r + '</w:p>';
}

/** Đường kẻ ngang nét liền, dài "dai" twip, đặt giữa vùng rộng "rong" twip */
function duongKe_(rong, dai) {
  const le = Math.max(Math.round((rong - dai) / 2), 0);
  return p_([], { can: 'center', vienTren: true, traiPhai: [le, le], cozMin: 3, dong: 240 });
}

function bangKhongVien_(cot, hang) {
  const grid = cot.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('');
  const rows = hang.map(function (h) {
    return '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + h.map(function (noiDung, j) {
      return '<w:tc><w:tcPr><w:tcW w:w="' + cot[j] + '" w:type="dxa"/></w:tcPr>' + (noiDung || '<w:p/>') + '</w:tc>';
    }).join('') + '</w:tr>';
  }).join('');
  return '<w:tbl><w:tblPr><w:tblW w:w="' + cot.reduce(function (a, b) { return a + b; }, 0) + '" w:type="dxa"/><w:tblLayout w:type="fixed"/>' +
    '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>' +
    '<w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + grid + '</w:tblGrid>' + rows + '</w:tbl>';
}

/** Ước lượng độ rộng dòng chữ Times New Roman (twip) để vẽ đường kẻ bằng độ dài dòng chữ */
function doRongChu_(text, sz, dam) {
  let w = 0;
  String(text).split('').forEach(function (c) {
    if (c === ' ') w += 0.25; else if (/[iIl.,:;\-'!|]/.test(c)) w += 0.3; else if (/[mwMW]/.test(c)) w += 0.85;
    else if (/[A-ZĐÀ-Ỹ]/.test(c) && c === c.toUpperCase()) w += 0.7; else w += 0.5;
  });
  return Math.round(w * sz * 20 * (dam ? 1.06 : 1));
}

/**
 * Tạo bộ tệp DOCX theo NĐ 30. d: {
 *   coQuanChuQuan, coQuanBanHanh, soKyHieu, diaDanhNgay, tenLoai, trichYeu, canCu,
 *   muc: [{cap, so, ten, noiDung}], quyenHan, chucVuCapTren, chucVu, nguoiKy, noiNhan: [..], duThao, le: {tren,duoi,trai,phai}
 * }
 * Trả về { 'đường/dẫn': 'nội dung xml' }
 */
function taoDocxND30_(d) {
  const le = d.le || ND30.LE_MAC_DINH;
  const vungRong = ND30.KHO_GIAY.w - Math.round((le.trai + le.phai) * ND30.MM);
  const cot1 = Math.round(vungRong * 0.45), cot2 = vungRong - cot1;
  const thutDau = 720; // 1,27 cm

  // Ô 1 và ô 2
  const o1 = (d.coQuanChuQuan ? p_([{ t: d.coQuanChuQuan, sz: 13, hoa: true }], { can: 'center' }) : '') +
    p_([{ t: d.coQuanBanHanh, sz: 13, b: true, hoa: true }], { can: 'center' }) +
    duongKe_(cot1, Math.round(cot1 * 0.38));
  const tieuNgu = 'Độc lập - Tự do - Hạnh phúc';
  const o2 = p_([{ t: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', sz: 12, b: true }], { can: 'center' }) +
    p_([{ t: tieuNgu, sz: 13, b: true }], { can: 'center' }) +
    duongKe_(cot2, Math.min(doRongChu_(tieuNgu, 13, true), cot2));
  const soKH = p_([{ t: d.soKyHieu, sz: 13 }], { can: 'center', truoc: 4 });
  const ngay = p_([{ t: d.diaDanhNgay, sz: 14, i: true }], { can: 'center', truoc: 4 });

  let body = bangKhongVien_([cot1, cot2], [[o1, o2], [soKH, ngay]]);

  // Tên loại và trích yếu
  body += p_([{ t: d.tenLoai || 'BÁO CÁO', sz: 14, b: true, hoa: true }], { can: 'center', truoc: 18, giuVoiSau: true });
  body += p_([{ t: d.trichYeu, sz: 14, b: true }], { can: 'center', giuVoiSau: true });
  body += duongKe_(vungRong, Math.round(vungRong * 0.3));
  body += p_([], { sau: 0 });

  const doan = function (t) { return p_([{ t: t, sz: 14 }], { can: 'both', thut: thutDau, sau: 6, dong: 276 }); };
  if (d.canCu) body += doan(d.canCu);

  (d.muc || []).forEach(function (m) {
    body += p_([{ t: m.so + ' ' + m.ten, sz: 14, b: true }], { can: 'both', thut: thutDau, truoc: m.cap === 1 ? 6 : 3, sau: 6, dong: 276, giuVoiSau: true });
    String(m.noiDung || '').split('\n').forEach(function (x) { if (String(x).trim()) body += doan(String(x).trim()); });
  });

  // Nơi nhận và chữ ký
  const nn = (d.noiNhan || []).filter(function (x) { return String(x).trim(); });
  let tNN = p_([{ t: 'Nơi nhận:', sz: 12, b: true, i: true }], { can: 'left', truoc: 12 });
  nn.forEach(function (x) { tNN += p_([{ t: x, sz: 11 }], { can: 'left' }); });
  let tKy = '';
  if (d.quyenHan) tKy += p_([{ t: d.quyenHan + ' ' + (d.chucVuCapTren || ''), sz: 14, b: true, hoa: true }], { can: 'center', truoc: 12 });
  tKy += p_([{ t: d.chucVu || '', sz: 14, b: true, hoa: true }], { can: 'center', truoc: d.quyenHan ? 0 : 12 });
  tKy += p_([{ t: d.duThao ? '(Dự thảo - chưa ký)' : '', sz: 12, i: true }], { can: 'center' });
  for (let i = 0; i < 3; i++) tKy += p_([], {});
  tKy += p_([{ t: d.nguoiKy || '', sz: 14, b: true }], { can: 'center', truoc: 12 });
  body += bangKhongVien_([Math.round(vungRong * 0.5), vungRong - Math.round(vungRong * 0.5)], [[tNN, tKy]]);

  const sect = '<w:sectPr><w:headerReference w:type="default" r:id="rIdH1"/><w:headerReference w:type="first" r:id="rIdH2"/>' +
    '<w:pgSz w:w="' + ND30.KHO_GIAY.w + '" w:h="' + ND30.KHO_GIAY.h + '"/>' +
    '<w:pgMar w:top="' + Math.round(le.tren * ND30.MM) + '" w:right="' + Math.round(le.phai * ND30.MM) + '" w:bottom="' + Math.round(le.duoi * ND30.MM) +
    '" w:left="' + Math.round(le.trai * ND30.MM) + '" w:header="567" w:footer="567" w:gutter="0"/><w:titlePg/></w:sectPr>';

  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const xmlDau = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return {
    '[Content_Types].xml': xmlDau + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
      '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
      '<Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>',
    '_rels/.rels': xmlDau + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>',
    'docProps/core.xml': xmlDau + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">' +
      '<dc:title>' + xmlEsc_(d.trichYeu) + '</dc:title><dc:creator>' + xmlEsc_(d.coQuanBanHanh) + '</dc:creator><dc:language>vi-VN</dc:language></cp:coreProperties>',
    'word/_rels/document.xml.rels': xmlDau + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '<Relationship Id="rIdT" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' +
      '<Relationship Id="rIdH1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>' +
      '<Relationship Id="rIdH2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header2.xml"/></Relationships>',
    'word/styles.xml': xmlDau + '<w:styles ' + NS + '><w:docDefaults><w:rPrDefault><w:rPr>' +
      '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/>' +
      '<w:color w:val="000000"/><w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="vi-VN" w:eastAsia="vi-VN"/></w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>',
    'word/settings.xml': xmlDau + '<w:settings ' + NS + '><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>',
    // Trang 2 trở đi: số trang giữa đầu trang, cỡ 14
    'word/header1.xml': xmlDau + '<w:hdr ' + NS + '>' + p_([{ field: 'PAGE', sz: 14 }], { can: 'center' }) + '</w:hdr>',
    // Trang đầu: không hiển thị số trang (bản dự thảo ghi chữ DỰ THẢO)
    'word/header2.xml': xmlDau + '<w:hdr ' + NS + '>' + p_(d.duThao ? [{ t: 'DỰ THẢO', sz: 12, b: true }] : [], { can: 'right' }) + '</w:hdr>',
    'word/document.xml': xmlDau + '<w:document ' + NS + '><w:body>' + body + sect + '</w:body></w:document>'
  };
}

/** Đóng gói thành tệp .docx (Apps Script) */
function dongGoiDocx_(files, ten) {
  const blobs = Object.keys(files).map(function (k) { return Utilities.newBlob(files[k], 'application/xml', k); });
  return Utilities.zip(blobs, ten).setContentType('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}

/* ===================== THÔNG TIN XUẤT VĂN BẢN ===================== */

function nhoTuyChonXuat_(maBaoCao, tc) {
  try { PropertiesService.getScriptProperties().setProperty('XUAT_' + maBaoCao, JSON.stringify(tc).slice(0, 8500)); } catch (e) {}
}
function tuyChonXuatDaLuu_(maBaoCao) {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('XUAT_' + maBaoCao) || '{}'); } catch (e) { return {}; }
}

function vietHoaDau_(s) { s = String(s || '').trim(); return s.charAt(0).toLocaleUpperCase('vi') + s.slice(1); }

/** Thông tin mặc định cho hộp thoại xuất Word theo NĐ 30 */
function thongTinXuat_(bc) {
  const vb = timTheoMa_('VAN_BAN', bc['Mã văn bản']) || {};
  const dv = timTheoMa_('DON_VI', bc['Mã đơn vị']) || {};
  const dvCha = dv['Mã đơn vị cấp trên'] ? (timTheoMa_('DON_VI', dv['Mã đơn vị cấp trên']) || {}) : {};
  const nk = timTheoMa_('NGUOI_DUNG', bc['Mã lãnh đạo phụ trách']) || {};
  const hs = docBang_('NHAN_SU').filter(function (x) { return x['Mã người dùng'] === nk['Mã người dùng']; })[0] || {};
  let chucDanh = String(hs['Chức danh ký'] || nk['Chức vụ'] || 'GIÁM ĐỐC').toUpperCase();
  let quyenHan = '', capTren = '';
  const m = chucDanh.match(/^(TM\.|KT\.|Q\.|TL\.|TUQ\.)\s*(.*)$/);
  if (m) { quyenHan = m[1]; capTren = m[2]; chucDanh = /^KT\./.test(quyenHan) ? 'PHÓ ' + capTren : String(nk['Chức vụ'] || capTren).toUpperCase(); }
  const tenBC = String(bc['Tên báo cáo'] || '');
  const ngayNay = new Date();
  const daLuu = tuyChonXuatDaLuu_(bc['Mã báo cáo']);
  return Object.assign({
    coQuanChuQuan: String(dvCha['Tên đơn vị'] || layCauHinh_('Tên cơ quan cấp trên', CAU_HINH_KHOI_TAO.TEN_CO_QUAN_CAP_TREN)).toUpperCase(),
    coQuanBanHanh: String(dv['Tên đơn vị'] || '').toUpperCase(),
    so: '', kyHieu: 'BC-' + String(dv['Mã viết tắt'] || '').replace(/^BC-/i, ''),
    diaDanh: String(layCauHinh_('Địa danh', 'Thanh Hóa')),
    ngayKy: Utilities.formatDate(ngayNay, Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    trichYeu: vietHoaDau_((tenBC.replace(/^Báo cáo\s*/i, '') || tenBC) + (bc['Kỳ báo cáo'] && tenBC.indexOf(bc['Kỳ báo cáo']) < 0 ? ' ' + bc['Kỳ báo cáo'] : '')),
    canCu: 'Thực hiện Văn bản số ' + (vb['Số văn bản'] || '...') + (vb['Ngày ban hành'] instanceof Date ? ' ngày ' + dinhDangNgay_(vb['Ngày ban hành']) : '') +
      (vb['Cơ quan ban hành'] ? ' của ' + vb['Cơ quan ban hành'] : '') + (vb['Trích yếu'] ? ' về việc ' + String(vb['Trích yếu']).replace(/^(v\/v|về việc)\s*/i, '') : '') +
      ', ' + (dv['Tên đơn vị'] || '') + ' báo cáo như sau:',
    quyenHan: quyenHan, chucVuCapTren: capTren, chucVu: chucDanh, nguoiKy: nk['Họ và tên'] || '',
    noiNhan: ['- ' + (vb['Cơ quan ban hành'] || 'Như trên') + ' (để b/c);', '- Lưu: VT.'],
    leTren: ND30.LE_MAC_DINH.tren, leDuoi: ND30.LE_MAC_DINH.duoi, leTrai: ND30.LE_MAC_DINH.trai, lePhai: ND30.LE_MAC_DINH.phai,
    chuanHoaTrinhBay: true
  }, daLuu);
}

/** Kiểm tra thể thức trước khi xuất. Trả về danh sách cảnh báo */
function kiemTraTheThuc_(tc, mucDaDanhSo) {
  const cb = [];
  const them = function (mucDo, nd) { cb.push({ muc_do: mucDo, noi_dung: nd }); };
  if (!String(tc.coQuanBanHanh || '').trim()) them('Cao', 'Thiếu tên cơ quan, đơn vị ban hành văn bản.');
  if (!String(tc.coQuanChuQuan || '').trim()) them('Thấp', 'Chưa có tên cơ quan chủ quản trực tiếp (bỏ trống nếu không có).');
  if (!/^BC-[A-ZĐ0-9]+(-[A-ZĐ0-9]+)*$/.test(String(tc.kyHieu || ''))) them('Trung bình', 'Ký hiệu nên có dạng BC-<chữ viết tắt in hoa của đơn vị>, ví dụ BC-BĐTTH.');
  if (tc.so && !/^\d+$/.test(String(tc.so))) them('Trung bình', 'Số văn bản chỉ gồm chữ số Ả Rập.');
  if (!String(tc.trichYeu || '').trim()) them('Cao', 'Thiếu trích yếu nội dung báo cáo.');
  if (String(tc.trichYeu || '').length > 250) them('Thấp', 'Trích yếu quá dài, nên ngắn gọn trong 1-2 dòng.');
  if (!String(tc.chucVu || '').trim()) them('Cao', 'Thiếu chức vụ người ký.');
  if (!String(tc.nguoiKy || '').trim()) them('Cao', 'Thiếu họ tên người ký.');
  if (/^(TS|ThS|PGS|GS|KS|CN)\.?\s/i.test(String(tc.nguoiKy || ''))) them('Trung bình', 'Không ghi học hàm, học vị trước họ tên người ký.');
  if (tc.quyenHan && ['TM.', 'KT.', 'Q.', 'TL.', 'TUQ.'].indexOf(tc.quyenHan) < 0) them('Trung bình', 'Quyền hạn ký chỉ dùng: TM., KT., Q., TL., TUQ.');
  const nn = (tc.noiNhan || []).filter(function (x) { return String(x).trim(); });
  if (!nn.length) them('Cao', 'Thiếu nơi nhận.');
  nn.forEach(function (x, i) {
    if (!/^[-+]\s/.test(x)) them('Thấp', 'Nơi nhận "' + x + '" nên bắt đầu bằng gạch đầu dòng "- ".');
    if (i < nn.length - 1 && !/;$/.test(x)) them('Thấp', 'Nơi nhận "' + x + '" nên kết thúc bằng dấu chấm phẩy.');
  });
  if (nn.length && !/^-\s*Lưu/i.test(nn[nn.length - 1])) them('Trung bình', 'Dòng cuối nơi nhận phải là "- Lưu: VT, ..."');
  if (nn.length && !/\.$/.test(nn[nn.length - 1])) them('Thấp', 'Dòng cuối nơi nhận kết thúc bằng dấu chấm.');
  const le = { tren: tc.leTren, duoi: tc.leDuoi, trai: tc.leTrai, phai: tc.lePhai };
  Object.keys(le).forEach(function (k) {
    const g = ND30.LE_GIOI_HAN[k];
    if (Number(le[k]) < g[0] || Number(le[k]) > g[1]) them('Trung bình', 'Lề ' + k + ' phải trong khoảng ' + g[0] + '-' + g[1] + ' mm.');
  });
  (mucDaDanhSo || []).forEach(function (m) {
    if (!String(m.noiDung || '').trim()) them('Cao', 'Mục "' + m.so + ' ' + m.ten + '" chưa có nội dung.');
    if (/\[cần bổ sung/i.test(m.noiDung || '')) them('Cao', 'Mục "' + m.so + ' ' + m.ten + '" còn chỗ [cần bổ sung ...].');
  });
  return cb;
}

/** Chuẩn bị dữ liệu mục cho bản xuất: nội dung + số liệu, đánh số lại, chuẩn hóa trình bày */
function mucXuat_(maBaoCao, chuanHoa) {
  return danhSoMuc_(noiDungCuaBaoCao_(maBaoCao).map(function (n) {
    let nd = String(n['Nội dung báo cáo'] || '').trim();
    if (n['Số liệu'] !== '' && n['Số liệu'] !== null && cacSo_(nd).indexOf(String(n['Số liệu']).replace(/[.,]/g, '')) < 0) {
      nd = (nd ? nd + '\n' : '') + '- Số liệu: ' + soVN_(n['Số liệu']) + ' ' + (n['Đơn vị tính'] || '') + (n['Nguồn số liệu'] ? ' (nguồn: ' + n['Nguồn số liệu'] + ')' : '') + '.';
    }
    return { tieuDe: n['Tiêu đề mục'], noiDung: chuanHoa ? chuanHoaTrinhBay_(nd) : nd };
  }));
}

/* ===================== HÀM GỌI TỪ GIAO DIỆN ===================== */

function getExportInfo(token, maBaoCao) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', maBaoCao);
    canQuyen_(bc && coQuyenXemBaoCao_(u, bc));
    const tc = thongTinXuat_(bc);
    return { tuyChon: tc, canhBao: kiemTraTheThuc_(tc, mucXuat_(maBaoCao, true)) };
  });
}

function checkFormat(token, maBaoCao, tc) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', maBaoCao);
    canQuyen_(bc && coQuyenXemBaoCao_(u, bc));
    return kiemTraTheThuc_(tc, mucXuat_(maBaoCao, true));
  });
}

/**
 * Đề xuất chuẩn hóa nội dung các mục. cheDo: 'trinh_bay' (quy tắc) hoặc 'van_phong' (AI).
 * Không tự ghi vào báo cáo: trả về danh sách đề xuất để người dùng duyệt từng mục.
 */
function standardizeReport(token, maBaoCao, cheDo, noiDungHienTai) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', maBaoCao);
    canQuyen_(bc && coQuyenXemBaoCao_(u, bc));
    const hienTai = {};
    (noiDungHienTai || []).forEach(function (x) { hienTai[x.ma] = x.noiDung; });
    const ds = noiDungCuaBaoCao_(maBaoCao).filter(function (n) { return coQuyenSuaMuc_(u, bc, n['Mã yêu cầu']); }).map(function (n) {
      return { ma: n['Mã nội dung'], tieuDe: n['Tiêu đề mục'], cu: hienTai[n['Mã nội dung']] !== undefined ? hienTai[n['Mã nội dung']] : String(n['Nội dung báo cáo'] || '') };
    }).filter(function (x) { return String(x.cu).trim(); });
    if (!ds.length) return [];

    if (cheDo === 'van_phong') {
      const schema = {
        type: 'object', additionalProperties: false, required: ['muc'],
        properties: { muc: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['ma', 'noi_dung'], properties: { ma: { type: 'string' }, noi_dung: { type: 'string' } } } } }
      };
      const text = 'Chuẩn hóa văn phong hành chính cho từng mục báo cáo dưới đây theo thông lệ văn bản hành chính nhà nước (Nghị định 30/2020/NĐ-CP):\n' +
        '- Câu văn rõ ràng, ngắn gọn, khách quan, dùng ngôi thứ ba (đơn vị), không dùng từ ngữ cảm xúc, khẩu ngữ, tiếng lóng.\n' +
        '- Viết đúng chính tả, dùng thuật ngữ chuẩn; viết hoa theo quy định (tên cơ quan, tổ chức, chức danh cụ thể).\n' +
        '- Giữ NGUYÊN mọi số liệu, tên riêng, mốc thời gian và ý; không thêm thông tin mới; không thêm số liệu.\n' +
        '- Ý liệt kê dùng gạch đầu dòng "-" (cấp con "+"). Không viết tiêu đề mục.\n' +
        'Trả về đúng mã mục (ma) và nội dung đã chuẩn hóa (noi_dung).\n<cac_muc>\n' +
        ds.map(function (x) { return '<muc ma="' + x.ma + '" tieu_de="' + String(x.tieuDe).replace(/"/g, "'") + '">\n' + x.cu + '\n</muc>'; }).join('\n') + '\n</cac_muc>';
      const kq = goiAI_([{ type: 'text', text: text }], schema, 16000);
      const j = JSON.parse(kq.text);
      const moi = {};
      (j.muc || []).forEach(function (m) { moi[m.ma] = m.noi_dung; });
      themDong_('AI_JOBS', {
        'Mã văn bản': bc['Mã văn bản'], 'Mã báo cáo': maBaoCao, 'Loại xử lý': 'CHUAN_HOA_VAN_PHONG', 'Tên mô hình AI': kq.model,
        'Phiên bản hướng dẫn AI': AI_PHIEN_BAN_HUONG_DAN, 'Trạng thái xử lý': 'Hoàn thành', 'Nội dung đầu vào': ds.length + ' mục',
        'Kết quả xử lý': chuoi_(kq.text, 45000), 'Thời điểm tạo': new Date(), 'Thời điểm hoàn thành': new Date()
      });
      return ds.map(function (x) {
        const m = moi[x.ma] !== undefined ? chuanHoaTrinhBay_(moi[x.ma]) : x.cu;
        const sl = soLieuGiuNguyen_(x.cu, m);
        return { ma: x.ma, tieuDe: x.tieuDe, cu: x.cu, moi: m, thayDoi: m !== x.cu, ai: true, soLieuOk: sl.ok, soLieuThieu: sl.thieu, soLieuThem: sl.them };
      });
    }
    return ds.map(function (x) {
      const m = chuanHoaTrinhBay_(x.cu);
      return { ma: x.ma, tieuDe: x.tieuDe, cu: x.cu, moi: m, thayDoi: m !== x.cu, ai: false, soLieuOk: true, soLieuThieu: [], soLieuThem: [] };
    });
  });
}
