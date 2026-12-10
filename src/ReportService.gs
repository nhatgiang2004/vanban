/**
 * VNPOST REPORT AI v1.0 - ReportService.gs
 * Tạo báo cáo (một văn bản - nhiều đơn vị), nhập nội dung, minh chứng, trang chủ.
 */

function noiDungCuaBaoCao_(maBaoCao) {
  const thuTu = {};
  docBang_('YEU_CAU').forEach(function (r) { thuTu[r['Mã yêu cầu']] = Number(r['Thứ tự hiển thị'] || 0); });
  return docBang_('NOI_DUNG_BAO_CAO').filter(function (n) { return n['Mã báo cáo'] === maBaoCao && n['Ghi chú'] !== 'DA_XOA'; })
    .map(function (n, i) { n._tt = n['Mã yêu cầu'] && thuTu[n['Mã yêu cầu']] !== undefined ? thuTu[n['Mã yêu cầu']] : 100000 + i; return n; })
    .sort(function (a, b) { return a._tt - b._tt; });
}

function lanhDaoPhuTrach_(maDonVi) {
  const dv = timTheoMa_('DON_VI', maDonVi) || {};
  if (dv['Mã người đứng đầu']) return dv['Mã người đứng đầu'];
  const ld = docBang_('NGUOI_DUNG').filter(function (x) { return x['Mã đơn vị'] === maDonVi && x['Vai trò'] === VAI_TRO.LANH_DAO && x['Trạng thái'] === 'Hoạt động'; })[0];
  return ld ? ld['Mã người dùng'] : '';
}

/** Tạo báo cáo cho một hoặc nhiều đơn vị từ một văn bản. Nếu đã có thì đồng bộ thêm mục mới của đề cương. */
function createReport(token, d) {
  return chay_(token, function (u) {
    const vb = timTheoMa_('VAN_BAN', d.maVanBan);
    if (!vb) throw new Error('Không tìm thấy văn bản.');
    canQuyen_(coQuyenXemVanBan_(u, vb));
    let dsDonVi = (d.donVi && d.donVi.length) ? d.donVi : [u['Mã đơn vị']];
    if (!laAdmin_(u)) dsDonVi = [u['Mã đơn vị']];
    const yc = yeuCauCuaVanBan_(d.maVanBan);
    const tatCa = docBang_('BAO_CAO');
    const ketQua = [];

    dsDonVi.forEach(function (maDV) {
      const dv = timTheoMa_('DON_VI', maDV);
      if (!dv) return;
      let bc = tatCa.filter(function (b) { return b['Mã văn bản'] === d.maVanBan && b['Mã đơn vị'] === maDV && b['Trạng thái'] !== 'CANCELLED'; })[0];
      let taoMoi = false;
      if (!bc) {
        bc = themDong_('BAO_CAO', {
          'Mã văn bản': d.maVanBan, 'Mã đơn vị': maDV,
          'Tên báo cáo': chuoi_(d.tenBaoCao, 500) || ('Báo cáo thực hiện ' + (vb['Trích yếu'] || ('văn bản ' + (vb['Số văn bản'] || vb['Mã văn bản'])))),
          'Kỳ báo cáo': chuoi_(d.kyBaoCao, 200), 'Người lập': u['Mã người dùng'], 'Mã lãnh đạo phụ trách': lanhDaoPhuTrach_(maDV),
          'Hạn hoàn thành': ngay_(d.hanHoanThanh) || vb['Hạn báo cáo'] || '', 'Trạng thái': 'DRAFT', 'Phiên bản hiện tại': 0,
          'Ngày tạo': new Date(), 'Ngày cập nhật': new Date()
        });
        taoMoi = true;
      }
      // Đồng bộ mục theo đề cương
      const daCo = docBang_('NOI_DUNG_BAO_CAO').filter(function (n) { return n['Mã báo cáo'] === bc['Mã báo cáo']; }).map(function (n) { return n['Mã yêu cầu']; });
      const moi = yc.filter(function (y) { return daCo.indexOf(y['Mã yêu cầu']) < 0; }).map(function (y) {
        return {
          'Mã báo cáo': bc['Mã báo cáo'], 'Mã yêu cầu': y['Mã yêu cầu'],
          'Tiêu đề mục': (y['Số thứ tự'] ? y['Số thứ tự'] + '. ' : '') + y['Tên nội dung yêu cầu'],
          'Nội dung báo cáo': '', 'Trạng thái minh chứng': 'Chưa có', 'Người nhập': u['Mã người dùng'], 'Ngày cập nhật': new Date(), 'Phiên bản': 0
        };
      });
      if (!yc.length && taoMoi) moi.push({ 'Mã báo cáo': bc['Mã báo cáo'], 'Mã yêu cầu': '', 'Tiêu đề mục': 'Nội dung báo cáo', 'Trạng thái minh chứng': 'Chưa có', 'Người nhập': u['Mã người dùng'], 'Ngày cập nhật': new Date(), 'Phiên bản': 0 });
      themNhieuDong_('NOI_DUNG_BAO_CAO', moi);
      if (taoMoi) {
        ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Tạo báo cáo', 'Báo cáo', bc['Mã báo cáo'], dv['Tên đơn vị']);
        if (maDV !== u['Mã đơn vị']) thongBaoLanhDao_(maDV, 'Báo cáo mới cần thực hiện', bc['Tên báo cáo'], 'BAO_CAO_MOI', bc['Mã báo cáo']);
      }
      ketQua.push({ maBaoCao: bc['Mã báo cáo'], donVi: dv['Tên đơn vị'], taoMoi: taoMoi, themMuc: moi.length });
    });
    if (vb['Trạng thái văn bản'] !== 'Đang thực hiện báo cáo') capNhatDong_('VAN_BAN', d.maVanBan, { 'Trạng thái văn bản': 'Đang thực hiện báo cáo' });
    return ketQua;
  });
}

function getReports(token, loc) {
  return chay_(token, function (u) {
    loc = loc || {};
    const dv = {}, vb = {}, nd = {};
    docBang_('DON_VI').forEach(function (x) { dv[x['Mã đơn vị']] = x['Tên đơn vị']; });
    docBang_('VAN_BAN').forEach(function (x) { vb[x['Mã văn bản']] = x; });
    docBang_('NOI_DUNG_BAO_CAO').forEach(function (n) {
      if (n['Ghi chú'] === 'DA_XOA') return;
      const k = n['Mã báo cáo']; nd[k] = nd[k] || [0, 0]; nd[k][1]++;
      if (String(n['Nội dung báo cáo'] || '').trim()) nd[k][0]++;
    });
    const q = String(loc.q || '').toLowerCase();
    const homNay = new Date();
    return docBang_('BAO_CAO').filter(function (b) {
      if (!coQuyenXemBaoCao_(u, b)) return false;
      if (loc.trangThai && b['Trạng thái'] !== loc.trangThai) return false;
      if (loc.choDuyet && b['Trạng thái'] !== 'SUBMITTED') return false;
      if (q && [b['Mã báo cáo'], b['Tên báo cáo'], dv[b['Mã đơn vị']]].join(' ').toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).reverse().map(function (b) {
      const o = Object.assign({}, b);
      const v = vb[b['Mã văn bản']] || {};
      o.tenDonVi = dv[b['Mã đơn vị']] || '';
      o.soVanBan = v['Số văn bản'] || b['Mã văn bản'];
      o.tienDo = nd[b['Mã báo cáo']] || [0, 0];
      o.quaHan = b['Hạn hoàn thành'] instanceof Date && b['Hạn hoàn thành'] < homNay && ['APPROVED', 'EXPORTED', 'CANCELLED'].indexOf(b['Trạng thái']) < 0;
      return o;
    });
  });
}

function getReportDetail(token, ma) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', ma);
    if (!bc) throw new Error('Không tìm thấy báo cáo.');
    canQuyen_(coQuyenXemBaoCao_(u, bc), 'Bạn không có quyền xem báo cáo này.');
    const vb = timTheoMa_('VAN_BAN', bc['Mã văn bản']) || {};
    const ten = {};
    docBang_('NGUOI_DUNG').forEach(function (x) { ten[x['Mã người dùng']] = x['Họ và tên']; });
    const yc = {};
    docBang_('YEU_CAU').forEach(function (r) { yc[r['Mã yêu cầu']] = r; });
    const mc = docBang_('MINH_CHUNG').filter(function (m) { return m['Mã báo cáo'] === ma; });
    const nv = docBang_('GIAO_VIEC').filter(function (g) { return g['Mã báo cáo'] === ma && g['Trạng thái'] !== 'Đã hủy'; })
      .map(function (g) { const o = Object.assign({}, g); o.tenNguoiDuocGiao = ten[g['Mã người được giao']] || ''; return o; });
    const muc = noiDungCuaBaoCao_(ma).map(function (n) {
      const y = yc[n['Mã yêu cầu']] || {};
      const o = Object.assign({}, n);
      delete o._tt;
      o.yeuCau = { noiDung: y['Nội dung yêu cầu nguyên văn'] || '', duLieu: y['Dữ liệu cần cung cấp'] || '', deCuong: y['Đề cương gợi ý'] || '', trang: y['Trang nguồn'] || '', batBuoc: laDung_(y['Bắt buộc thực hiện']) };
      o.minhChung = mc.filter(function (m) { return m['Mã nội dung'] === n['Mã nội dung']; });
      o.nguoiPhuTrach = nv.filter(function (g) { return g['Mã yêu cầu'] === n['Mã yêu cầu']; }).map(function (g) { return g.tenNguoiDuocGiao; });
      o.tenNguoiCapNhat = ten[n['Người cập nhật']] || '';
      o.duocSua = coQuyenSuaMuc_(u, bc, n['Mã yêu cầu']);
      return o;
    });
    const duyet = docBang_('DUYET_BAO_CAO').filter(function (x) { return x['Mã báo cáo'] === ma; })
      .map(function (x) { const o = Object.assign({}, x); o.tenNguoiDuyet = ten[x['Mã người duyệt']] || ''; return o; });
    const phienBan = docBang_('PHIEN_BAN_BAO_CAO').filter(function (x) { return x['Mã báo cáo'] === ma; })
      .map(function (x) { const o = Object.assign({}, x); delete o['Nội dung chụp tại thời điểm lưu']; o.tenNguoiTao = ten[x['Người tạo phiên bản']] || ''; return o; });
    const st = bc['Trạng thái'];
    const coTheGui = TRANG_THAI_DUOC_SUA.indexOf(st) >= 0 && (laAdmin_(u) || laLanhDao_(u) || bc['Người lập'] === u['Mã người dùng'] || nhiemVuCuaToi_(u, ma).length > 0);
    const duyetDuoc = coQuyenDuyet_(u, bc);
    return {
      baoCao: bc, tenTrangThai: TRANG_THAI_BC[st] || st, vanBan: vb, muc: muc, nhiemVu: nv, lichSuDuyet: duyet, phienBan: phienBan,
      tenDonVi: (timTheoMa_('DON_VI', bc['Mã đơn vị']) || {})['Tên đơn vị'] || '',
      tenNguoiLap: ten[bc['Người lập']] || '', tenLanhDao: ten[bc['Mã lãnh đạo phụ trách']] || '',
      quyen: {
        gui: coTheGui && st !== 'SUBMITTED',
        duyet: duyetDuoc && st === 'SUBMITTED',
        yeuCauSua: duyetDuoc && st === 'SUBMITTED',
        moLai: duyetDuoc && (st === 'APPROVED' || st === 'EXPORTED'),
        xuatChinhThuc: (laAdmin_(u) || (laLanhDao_(u) && bc['Mã đơn vị'] === u['Mã đơn vị'])) && (st === 'APPROVED' || st === 'EXPORTED'),
        xuatNhap: true,
        giaoViec: (laAdmin_(u) || (laLanhDao_(u) && bc['Mã đơn vị'] === u['Mã đơn vị'])) && ['APPROVED', 'EXPORTED', 'CANCELLED'].indexOf(st) < 0,
        themMuc: (laAdmin_(u) || laLanhDao_(u)) && TRANG_THAI_DUOC_SUA.indexOf(st) >= 0,
        huy: (laAdmin_(u) || (laLanhDao_(u) && bc['Mã đơn vị'] === u['Mã đơn vị'])) && ['EXPORTED', 'CANCELLED'].indexOf(st) < 0
      }
    };
  });
}

/** Lưu nội dung (lưu nháp tự động hoặc bấm Lưu). items: [{ma, noiDung, soLieu, donViTinh, nguon}] */
function saveReportContent(token, maBaoCao, items) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', maBaoCao);
    if (!bc) throw new Error('Không tìm thấy báo cáo.');
    canQuyen_(coQuyenXemBaoCao_(u, bc));
    if (TRANG_THAI_DUOC_SUA.indexOf(bc['Trạng thái']) < 0) throw new Error('Báo cáo đang ở trạng thái "' + (TRANG_THAI_BC[bc['Trạng thái']] || bc['Trạng thái']) + '", không thể sửa.');
    const hienCo = {};
    docBang_('NOI_DUNG_BAO_CAO').forEach(function (n) { if (n['Mã báo cáo'] === maBaoCao) hienCo[n['Mã nội dung']] = n; });
    let soMuc = 0;
    (items || []).forEach(function (it) {
      const n = hienCo[it.ma];
      if (!n) return;
      if (!coQuyenSuaMuc_(u, bc, n['Mã yêu cầu'])) return;
      const noiDung = chuoi_(it.noiDung, 45000);
      const soLieu = it.soLieu === '' || it.soLieu === null || it.soLieu === undefined ? '' : (isNaN(Number(it.soLieu)) ? chuoi_(it.soLieu, 100) : Number(it.soLieu));
      const dvt = chuoi_(it.donViTinh, 50), nguon = chuoi_(it.nguon, 500);
      if (String(n['Nội dung báo cáo']) === noiDung && String(n['Số liệu']) === String(soLieu) && String(n['Đơn vị tính']) === dvt && String(n['Nguồn số liệu']) === nguon) return;
      capNhatDong_('NOI_DUNG_BAO_CAO', it.ma, {
        'Nội dung báo cáo': noiDung, 'Số liệu': soLieu, 'Đơn vị tính': dvt, 'Nguồn số liệu': nguon,
        'Người cập nhật': u['Mã người dùng'], 'Ngày cập nhật': new Date(), 'Phiên bản': Number(n['Phiên bản'] || 0) + 1
      });
      soMuc++;
    });
    if (soMuc) {
      const patch = { 'Ngày cập nhật': new Date() };
      if (bc['Trạng thái'] === 'DRAFT') patch['Trạng thái'] = 'IN_PROGRESS';
      capNhatDong_('BAO_CAO', maBaoCao, patch);
      ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Lưu nội dung báo cáo', 'Báo cáo', maBaoCao, soMuc + ' mục');
    }
    return { soMuc: soMuc, luc: new Date() };
  });
}

function addSection(token, maBaoCao, tieuDe) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', maBaoCao);
    canQuyen_(bc && (laAdmin_(u) || (laLanhDao_(u) && bc['Mã đơn vị'] === u['Mã đơn vị'])) && TRANG_THAI_DUOC_SUA.indexOf(bc['Trạng thái']) >= 0);
    const t = chuoi_(tieuDe, 300);
    if (!t) throw new Error('Vui lòng nhập tiêu đề mục.');
    return themDong_('NOI_DUNG_BAO_CAO', { 'Mã báo cáo': maBaoCao, 'Mã yêu cầu': '', 'Tiêu đề mục': t, 'Trạng thái minh chứng': 'Chưa có', 'Người nhập': u['Mã người dùng'], 'Ngày cập nhật': new Date(), 'Phiên bản': 0 });
  });
}

function uploadEvidence(token, maBaoCao, maNoiDung, file, moTa) {
  return chay_(token, function (u) {
    const bc = timTheoMa_('BAO_CAO', maBaoCao);
    if (!bc) throw new Error('Không tìm thấy báo cáo.');
    const nd = maNoiDung ? timTheoMa_('NOI_DUNG_BAO_CAO', maNoiDung) : null;
    canQuyen_(coQuyenSuaMuc_(u, bc, nd ? nd['Mã yêu cầu'] : ''), 'Bạn không có quyền tải minh chứng cho mục này.');
    const tep = luuTep_(file, KHOA.EVIDENCE, maBaoCao + '_' + file.name);
    const mc = themDong_('MINH_CHUNG', {
      'Mã báo cáo': maBaoCao, 'Mã nội dung': maNoiDung || '', 'Tên tệp': chuoi_(file.name, 200), 'Mã tệp trên Drive': tep.id,
      'Đường dẫn tệp': tep.url, 'Loại tệp': tep.loai, 'Người tải lên': u['Mã người dùng'], 'Ngày tải lên': new Date(), 'Mô tả': chuoi_(moTa, 500)
    });
    if (nd) capNhatDong_('NOI_DUNG_BAO_CAO', maNoiDung, { 'Trạng thái minh chứng': 'Có minh chứng' });
    ghiNhatKy_(u['Mã người dùng'], u['Mã đơn vị'], 'Tải minh chứng', 'Báo cáo', maBaoCao, file.name);
    return mc;
  });
}

/* ===================== TRANG CHỦ ===================== */

function getDashboard(token) {
  return chay_(token, function (u) {
    const homNay = new Date();
    const sau7 = new Date(homNay.getTime() + 7 * 86400000);
    const bcs = docBang_('BAO_CAO').filter(function (b) { return coQuyenXemBaoCao_(u, b) && b['Trạng thái'] !== 'CANCELLED'; });
    const dem = {};
    Object.keys(TRANG_THAI_BC).forEach(function (k) { dem[k] = 0; });
    bcs.forEach(function (b) { dem[b['Trạng thái']] = (dem[b['Trạng thái']] || 0) + 1; });
    const xong = function (b) { return ['APPROVED', 'EXPORTED'].indexOf(b['Trạng thái']) >= 0; };
    const quaHan = bcs.filter(function (b) { return !xong(b) && b['Hạn hoàn thành'] instanceof Date && b['Hạn hoàn thành'] < homNay; });
    const sapHan = bcs.filter(function (b) { return !xong(b) && b['Hạn hoàn thành'] instanceof Date && b['Hạn hoàn thành'] >= homNay && b['Hạn hoàn thành'] <= sau7; });
    const dv = {};
    docBang_('DON_VI').forEach(function (x) { dv[x['Mã đơn vị']] = x['Tên đơn vị']; });
    const rut = function (b) { return { ma: b['Mã báo cáo'], ten: b['Tên báo cáo'], donVi: dv[b['Mã đơn vị']] || '', trangThai: b['Trạng thái'], han: b['Hạn hoàn thành'] }; };

    const kq = {
      vaiTro: u['Vai trò'],
      the: [],
      quaHan: quaHan.slice(0, 10).map(rut),
      sapHan: sapHan.sort(function (a, b) { return a['Hạn hoàn thành'] - b['Hạn hoàn thành']; }).slice(0, 10).map(rut),
      choDuyet: bcs.filter(function (b) { return b['Trạng thái'] === 'SUBMITTED' && coQuyenDuyet_(u, b); }).slice(0, 10).map(rut),
      canSua: bcs.filter(function (b) { return b['Trạng thái'] === 'REVISION'; }).slice(0, 10).map(rut),
      nhiemVu: [],
      chuaDoc: docBang_('THONG_BAO').filter(function (t) { return t['Mã người nhận'] === u['Mã người dùng'] && !laDung_(t['Đã đọc']); }).length
    };
    if (laAdmin_(u)) {
      const vbs = docBang_('VAN_BAN');
      kq.the = [
        ['Đơn vị', docBang_('DON_VI').filter(function (d) { return d['Trạng thái'] === 'Hoạt động'; }).length, 'building-2'],
        ['Nhân sự', docBang_('NGUOI_DUNG').filter(function (d) { return d['Trạng thái'] === 'Hoạt động'; }).length, 'users'],
        ['Văn bản', vbs.length, 'file-text'], ['Báo cáo', bcs.length, 'clipboard-list'],
        ['Đã duyệt', dem.APPROVED + dem.EXPORTED, 'badge-check'], ['Chưa hoàn thành', bcs.length - dem.APPROVED - dem.EXPORTED, 'hourglass'],
        ['Quá hạn', quaHan.length, 'alarm-clock']
      ];
    } else if (laLanhDao_(u)) {
      const vbs = docBang_('VAN_BAN').filter(function (v) { return donViNhan_(v).indexOf(u['Mã đơn vị']) >= 0 && v['Trạng thái văn bản'] !== 'Đang thực hiện báo cáo' && v['Trạng thái văn bản'] !== 'Đã hủy'; });
      kq.the = [
        ['Văn bản mới', vbs.length, 'file-plus'], ['Cần duyệt', kq.choDuyet.length, 'badge-check'],
        ['Đang thực hiện', dem.DRAFT + dem.IN_PROGRESS + dem.REVISION + dem.REOPENED, 'pen-line'],
        ['Chậm tiến độ', quaHan.length, 'alarm-clock'], ['Hoàn thành', dem.APPROVED + dem.EXPORTED, 'circle-check']
      ];
    } else {
      kq.the = [
        ['Đang làm', dem.DRAFT + dem.IN_PROGRESS + dem.REOPENED, 'pen-line'], ['Cần chỉnh sửa', dem.REVISION, 'triangle-alert'],
        ['Chờ duyệt', dem.SUBMITTED, 'send'], ['Đã hoàn thành', dem.APPROVED + dem.EXPORTED, 'circle-check']
      ];
    }
    kq.nhiemVu = docBang_('GIAO_VIEC').filter(function (g) {
      return g['Mã người được giao'] === u['Mã người dùng'] && ['Đã hoàn thành', 'Đã hủy'].indexOf(g['Trạng thái']) < 0;
    }).slice(0, 10);
    if (!laAdmin_(u) && !laLanhDao_(u)) kq.the.unshift(['Nhiệm vụ của tôi', kq.nhiemVu.length, 'list-checks']);
    return kq;
  });
}
