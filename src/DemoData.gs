/**
 * DỮ LIỆU DEMO cho toàn bộ 16 Sheet
 * ------------------------------------------------------------------
 * Cách dùng (trong trình soạn thảo Apps Script):
 *   1. Chạy caiDatHeThong() trước (nếu chưa chạy).
 *   2. Chọn hàm taoDuLieuDemo > Chạy. Mở Nhật ký thực thi để xem
 *      danh sách tài khoản demo và MẬT KHẨU DEMO (chỉ in một lần).
 *   3. Muốn xóa sạch dữ liệu demo: chạy xoaDuLieuDemo().
 *
 * - Chạy lại taoDuLieuDemo() nhiều lần không tạo trùng.
 * - Mọi dòng demo được ghi nhận mã trong Script Property DEMO_MA, nên
 *   xoaDuLieuDemo() chỉ xóa đúng các dòng demo, không đụng dữ liệu thật.
 * - Số văn bản, tên người trong dữ liệu demo là giả định để minh họa.
 */

const DEMO_KHOA = { DA_TAO: 'DEMO_DA_TAO', MA: 'DEMO_MA' };

function taoDuLieuDemo() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty(DEMO_KHOA.DA_TAO)) {
    Logger.log('Dữ liệu demo đã được tạo lúc ' + props.getProperty(DEMO_KHOA.DA_TAO) + '. Không tạo thêm. Muốn tạo lại: chạy xoaDuLieuDemo() rồi chạy lại taoDuLieuDemo().');
    return false;
  }
  // Tự cài đặt / bổ sung Sheet và cột còn thiếu trước khi ghi dữ liệu
  if (!cauTrucDayDu_()) {
    Logger.log('Thiếu Sheet hoặc cột. Tự chạy caiDatHeThong() để bổ sung...');
    caiDatHeThong();
    if (!cauTrucDayDu_()) throw new Error('Không bổ sung được cấu trúc dữ liệu. Hãy kiểm tra tệp Config.gs đã là bản mới nhất.');
  }

  const ghiNhan = {};   // { SHEET: [mã, ...] } để xóa về sau
  const ghi = function (sheet, ma) { (ghiNhan[sheet] = ghiNhan[sheet] || []).push(ma); return ma; };
  const them = function (sheet, obj) { const r = themDong_(sheet, obj); ghi(sheet, r[KHOA_CHINH[sheet][0]]); return r; };
  const themNhieu = function (sheet, list) { themNhieuDong_(sheet, list).forEach(function (r) { ghi(sheet, r[KHOA_CHINH[sheet][0]]); }); return list; };
  const now = new Date();
  const N = function (soNgay, gio) { const d = new Date(now.getTime() + soNgay * 86400000); if (gio !== undefined) d.setHours(gio, 0, 0, 0); return d; };

  /* ---------- 1. ĐƠN VỊ ---------- */
  let donVi = docBang_('DON_VI');
  const timDV = function (vt) { return donVi.filter(function (x) { return x['Mã viết tắt'] === vt; })[0]; };
  let tinh = timDV('BDT-TH');
  if (!tinh) { tinh = them('DON_VI', { 'Mã viết tắt': 'BDT-TH', 'Tên đơn vị': 'Bưu điện tỉnh Thanh Hóa', 'Loại đơn vị': 'Bưu điện tỉnh', 'Trạng thái': 'Hoạt động', 'Ngày tạo': now, 'Người tạo': 'DEMO' }); donVi.push(tinh); }
  const dsDonVi = [
    ['P-KHKD', 'Phòng Kế hoạch - Kinh doanh', 'Phòng chức năng', '27 Trần Phú, P. Điện Biên, TP. Thanh Hóa', '0237 3852 101'],
    ['P-TCHC', 'Phòng Tổ chức - Hành chính', 'Phòng chức năng', '27 Trần Phú, P. Điện Biên, TP. Thanh Hóa', '0237 3852 102'],
    ['BDKV-THH', 'Bưu điện khu vực Thiệu Hóa', 'Bưu điện khu vực', 'Thị trấn Thiệu Hóa, huyện Thiệu Hóa', '0237 3842 201'],
    ['BDKV-DS', 'Bưu điện khu vực Đông Sơn', 'Bưu điện khu vực', 'Thị trấn Rừng Thông, huyện Đông Sơn', '0237 3690 202'],
    ['BDKV-SS', 'Bưu điện khu vực Sầm Sơn', 'Bưu điện khu vực', 'Đường Lê Lợi, TP. Sầm Sơn', '0237 3821 203'],
    ['BDKV-BS', 'Bưu điện khu vực Bỉm Sơn', 'Bưu điện khu vực', 'Đường Trần Phú, TX. Bỉm Sơn', '0237 3824 204'],
    ['TT-KTVC', 'Trung tâm Khai thác - Vận chuyển', 'Trung tâm', 'Khu công nghiệp Lễ Môn, TP. Thanh Hóa', '0237 3910 205']
  ];
  dsDonVi.forEach(function (d) {
    const cu = timDV(d[0]);
    if (cu) { if (cu['Người tạo'] === 'DEMO') ghi('DON_VI', cu['Mã đơn vị']); return; } // lần chạy dở trước
    donVi.push(them('DON_VI', {
      'Mã viết tắt': d[0], 'Tên đơn vị': d[1], 'Mã đơn vị cấp trên': tinh['Mã đơn vị'], 'Loại đơn vị': d[2],
      'Địa chỉ': d[3], 'Số điện thoại': d[4], 'Trạng thái': 'Hoạt động', 'Ngày tạo': N(-60), 'Người tạo': 'DEMO', 'Ghi chú': 'Dữ liệu demo'
    }));
  });
  const DV = {}; donVi.forEach(function (d) { DV[d['Mã viết tắt']] = d['Mã đơn vị']; });

  /* ---------- 2. NGƯỜI DÙNG + NHÂN SỰ ---------- */
  const matKhauDemo = taoMatKhauTam_();
  const nguoiDung = docBang_('NGUOI_DUNG');
  const taiKhoanMoi = [];
  const ND = {}; // tên đăng nhập -> mã người dùng
  const admin = nguoiDung.filter(function (u) { return u['Vai trò'] === VAI_TRO.ADMIN; })[0];
  const maAdmin = admin ? admin['Mã người dùng'] : 'HỆ THỐNG';
  const dsNguoi = [
    // tên đăng nhập, họ tên, viết tắt đơn vị, vai trò, chức vụ, bộ phận, chức danh ký
    ['gd.tinh', 'Lê Văn Hùng', 'BDT-TH', 'LANH_DAO', 'Giám đốc', 'Ban Giám đốc', 'GIÁM ĐỐC'],
    ['pgd.tinh', 'Nguyễn Thị Thanh Hương', 'BDT-TH', 'LANH_DAO', 'Phó Giám đốc', 'Ban Giám đốc', 'PHÓ GIÁM ĐỐC'],
    ['tp.khkd', 'Nguyễn Thị Lan', 'P-KHKD', 'LANH_DAO', 'Trưởng phòng', 'Phòng KHKD', 'TRƯỞNG PHÒNG'],
    ['nv.khkd', 'Trần Minh Đức', 'P-KHKD', 'NHAN_VIEN', 'Chuyên viên kế hoạch', 'Phòng KHKD', ''],
    ['tp.tchc', 'Phạm Văn Nam', 'P-TCHC', 'LANH_DAO', 'Trưởng phòng', 'Phòng TCHC', 'TRƯỞNG PHÒNG'],
    ['nv.tchc', 'Hoàng Thị Mai', 'P-TCHC', 'NHAN_VIEN', 'Chuyên viên an toàn lao động', 'Phòng TCHC', ''],
    ['gd.thieuhoa', 'Giám đốc BĐKV Thiệu Hóa (mẫu)', 'BDKV-THH', 'LANH_DAO', 'Giám đốc', 'Ban Giám đốc', 'GIÁM ĐỐC'],
    ['nv.thieuhoa', 'Nhân viên BĐKV Thiệu Hóa (mẫu)', 'BDKV-THH', 'NHAN_VIEN', 'Nhân viên kinh doanh', 'Tổ Kinh doanh', ''],
    ['nv2.thieuhoa', 'Đỗ Thị Hồng Nhung', 'BDKV-THH', 'NHAN_VIEN', 'Giao dịch viên', 'Tổ Hành chính công', ''],
    ['gd.dongson', 'Vũ Đình Thắng', 'BDKV-DS', 'LANH_DAO', 'Giám đốc', 'Ban Giám đốc', 'GIÁM ĐỐC'],
    ['nv.dongson', 'Lê Thị Thu Hà', 'BDKV-DS', 'NHAN_VIEN', 'Nhân viên tổng hợp', 'Tổ Kinh doanh', ''],
    ['gd.samson', 'Ngô Quang Huy', 'BDKV-SS', 'LANH_DAO', 'Giám đốc', 'Ban Giám đốc', 'GIÁM ĐỐC'],
    ['nv.samson', 'Bùi Thị Hạnh', 'BDKV-SS', 'NHAN_VIEN', 'Nhân viên kinh doanh', 'Tổ Kinh doanh', ''],
    ['nv2.samson', 'Phan Văn Toàn', 'BDKV-SS', 'NHAN_VIEN', 'Giao dịch viên', 'Tổ Bưu chính công ích', ''],
    ['gd.bimson', 'Trịnh Văn Long', 'BDKV-BS', 'LANH_DAO', 'Giám đốc', 'Ban Giám đốc', 'GIÁM ĐỐC'],
    ['nv.bimson', 'Mai Thị Phương', 'BDKV-BS', 'NHAN_VIEN', 'Nhân viên tổng hợp', 'Tổ Kinh doanh', ''],
    ['gd.ktvc', 'Đặng Văn Tú', 'TT-KTVC', 'LANH_DAO', 'Giám đốc Trung tâm', 'Ban Giám đốc', 'GIÁM ĐỐC'],
    ['nv.ktvc', 'Lương Văn Sơn', 'TT-KTVC', 'NHAN_VIEN', 'Nhân viên khai thác', 'Tổ Khai thác', '']
  ];
  const lanhDaoDV = {};
  dsNguoi.forEach(function (m, i) {
    const maDV = DV[m[2]];
    const laLD = m[3] === 'LANH_DAO';
    const coSan = nguoiDung.filter(function (u) { return String(u['Tên đăng nhập']).toLowerCase() === m[0]; })[0];
    if (coSan) {
      ND[m[0]] = coSan['Mã người dùng'];
      if (coSan['Ghi chú'] === 'DEMO') { // tài khoản demo từ lần chạy dở trước: ghi nhận lại, bổ sung hồ sơ nhân sự nếu thiếu
        ghi('NGUOI_DUNG', coSan['Mã người dùng']);
        capNhatDong_('NGUOI_DUNG', coSan['Mã người dùng'], { 'Mật khẩu đã mã hóa': bamMatKhau_(matKhauDemo) });
        taiKhoanMoi.push(m);
      }
      if (!docBang_('NHAN_SU').some(function (x) { return x['Mã người dùng'] === coSan['Mã người dùng']; })) {
        (coSan['Ghi chú'] === 'DEMO' ? them : themDong_)('NHAN_SU', {
          'Mã người dùng': coSan['Mã người dùng'], 'Họ và tên': coSan['Họ và tên'], 'Mã đơn vị': coSan['Mã đơn vị'], 'Bộ phận': m[5], 'Chức vụ': coSan['Chức vụ'] || m[4],
          'Chức danh ký': m[6], 'Là lãnh đạo': laLD, 'Quyền ký báo cáo': laLD, 'Quyền lập báo cáo': true, 'Quyền duyệt báo cáo': laLD,
          'Trạng thái': 'Hoạt động', 'Ngày tạo': now, 'Người tạo': maAdmin, 'Ghi chú': 'Dữ liệu demo'
        });
      }
    }
    else {
      const u = them('NGUOI_DUNG', {
        'Tên đăng nhập': m[0], 'Mật khẩu đã mã hóa': bamMatKhau_(matKhauDemo), 'Họ và tên': m[1], 'Mã đơn vị': maDV,
        'Vai trò': m[3], 'Chức vụ': m[4], 'Số điện thoại': "'09" + String(12345670 + i * 1117).slice(0, 8), 'Email': m[0].replace('.', '_') + '@demo.local',
        'Là lãnh đạo': laLD, 'Trạng thái': 'Hoạt động', 'Lần đăng nhập cuối': N(-(i % 5), 8 + (i % 4)), 'Ngày tạo': N(-45), 'Người tạo': maAdmin, 'Ghi chú': 'DEMO'
      });
      ND[m[0]] = u['Mã người dùng'];
      taiKhoanMoi.push(m);
      them('NHAN_SU', {
        'Mã người dùng': u['Mã người dùng'], 'Họ và tên': m[1], 'Mã đơn vị': maDV, 'Bộ phận': m[5], 'Chức vụ': m[4],
        'Chức danh ký': m[6], 'Là lãnh đạo': laLD, 'Quyền ký báo cáo': laLD, 'Quyền lập báo cáo': true, 'Quyền duyệt báo cáo': laLD,
        'Mã người quản lý': '', 'Số điện thoại': u['Số điện thoại'], 'Email': u['Email'], 'Trạng thái': 'Hoạt động',
        'Ngày tạo': N(-45), 'Người tạo': maAdmin, 'Ghi chú': 'Dữ liệu demo'
      });
    }
    if (laLD && !lanhDaoDV[maDV]) lanhDaoDV[maDV] = ND[m[0]];
  });
  // Gắn người quản lý cho nhân sự demo và người đứng đầu đơn vị (nếu còn trống)
  docBang_('NHAN_SU').forEach(function (ns) {
    if (ns['Ghi chú'] === 'Dữ liệu demo' && !laDung_(ns['Là lãnh đạo']) && lanhDaoDV[ns['Mã đơn vị']]) capNhatDong_('NHAN_SU', ns['Mã nhân sự'], { 'Mã người quản lý': lanhDaoDV[ns['Mã đơn vị']] });
  });
  donVi.forEach(function (d) {
    const ld = lanhDaoDV[d['Mã đơn vị']];
    if (ld && !d['Mã người đứng đầu']) {
      const u = timTheoMa_('NGUOI_DUNG', ld);
      capNhatDong_('DON_VI', d['Mã đơn vị'], { 'Mã người đứng đầu': ld, 'Tên người đứng đầu': u ? u['Họ và tên'] : '' });
    }
  });

  /* ---------- 3. VĂN BẢN + YÊU CẦU ---------- */
  const taoPdf_ = function (ten, tieuDe, noiDung, khoaThuMuc) {
    try {
      const html = '<html><body style="font-family:Times New Roman;font-size:14pt"><p style="text-align:center"><b>' + tieuDe + '</b></p>' +
        noiDung.map(function (x) { return '<p>' + x + '</p>'; }).join('') + '<p><i>(Tài liệu demo)</i></p></body></html>';
      const blob = Utilities.newBlob(html, 'text/html', ten + '.html').getAs('application/pdf').setName(ten + '.pdf');
      const f = thuMuc_(khoaThuMuc).createFile(blob);
      (ghiNhan._TEP = ghiNhan._TEP || []).push(f.getId());
      return { id: f.getId(), url: f.getUrl(), ten: ten + '.pdf' };
    } catch (e) { Logger.log('Không tạo được tệp demo ' + ten + ': ' + e.message); return { id: '', url: '', ten: ten + '.pdf' }; }
  };

  const dsVanBan = [
    { so: '1520/BĐVN-KHKD', coQuan: 'Tổng công ty Bưu điện Việt Nam', ban: -20, nhan: -18, han: 5, tt: 'Đang thực hiện báo cáo', ai: 'Đã phân tích',
      trich: 'V/v báo cáo kết quả triển khai dịch vụ bưu chính công ích và hành chính công năm 2026',
      tomTat: 'Tổng công ty đề nghị các Bưu điện tỉnh báo cáo kết quả tiếp nhận, trả kết quả thủ tục hành chính qua bưu chính công ích, chi trả lương hưu và trợ cấp xã hội năm 2026; nêu khó khăn và đề xuất.',
      donVi: ['BDKV-THH', 'BDKV-DS', 'BDKV-SS', 'BDKV-BS'],
      yc: [
        ['Kết quả thực hiện dịch vụ hành chính công', 'Báo cáo số hồ sơ thủ tục hành chính tiếp nhận và trả kết quả qua dịch vụ bưu chính công ích, tỷ lệ trả đúng hạn.', 'Số hồ sơ tiếp nhận; số hồ sơ trả kết quả; tỷ lệ đúng hạn (%)', 'Nêu tổng số hồ sơ, so sánh cùng kỳ, các lĩnh vực chủ yếu.'],
        ['Kết quả chi trả lương hưu, trợ cấp xã hội', 'Báo cáo số lượt và số tiền chi trả lương hưu, trợ cấp bảo hiểm xã hội, trợ cấp ưu đãi người có công qua hệ thống bưu điện.', 'Số lượt chi trả; số tiền (tỷ đồng); tỷ lệ chi trả tại nhà (%)', 'Nêu số liệu, tỷ lệ, an toàn tiền mặt.'],
        ['Khó khăn, vướng mắc', 'Nêu khó khăn, vướng mắc trong quá trình triển khai.', '', 'Phân theo nhóm: cơ chế, nhân lực, hạ tầng.'],
        ['Đề xuất, kiến nghị', 'Đề xuất, kiến nghị với Tổng công ty và các cơ quan liên quan.', '', 'Kiến nghị cụ thể, có địa chỉ.']
      ] },
    { so: '356/UBND-KSTTHC', coQuan: 'Ủy ban nhân dân tỉnh Thanh Hóa', ban: -10, nhan: -9, han: 12, tt: 'Đang thực hiện báo cáo', ai: 'Đã phân tích',
      trich: 'V/v báo cáo tình hình chuyển đổi số và thanh toán không dùng tiền mặt quý IV năm 2026',
      tomTat: 'UBND tỉnh đề nghị các đơn vị báo cáo kết quả chuyển đổi số, thanh toán không dùng tiền mặt trong quý IV/2026 và nhiệm vụ, giải pháp quý tiếp theo.',
      donVi: ['BDKV-THH', 'BDKV-DS', 'P-KHKD'],
      yc: [
        ['Kết quả chuyển đổi số', 'Báo cáo kết quả hỗ trợ người dân cài đặt, kích hoạt định danh điện tử, dịch vụ công trực tuyến.', 'Số tài khoản định danh hỗ trợ; số hồ sơ dịch vụ công trực tuyến', 'Nêu số liệu và mô hình tiêu biểu.'],
        ['Thanh toán không dùng tiền mặt', 'Báo cáo tỷ lệ giao dịch thanh toán không dùng tiền mặt tại bưu cục.', 'Tỷ lệ giao dịch không tiền mặt (%); số điểm chấp nhận QR', 'So sánh với quý trước.'],
        ['Nhiệm vụ, giải pháp quý tiếp theo', 'Nêu nhiệm vụ, giải pháp trọng tâm quý I năm 2027.', '', 'Liệt kê 3 đến 5 nhiệm vụ trọng tâm.']
      ] },
    { so: '128/BĐTTH-TCHC', coQuan: 'Bưu điện tỉnh Thanh Hóa', ban: -7, nhan: -7, han: 8, tt: 'Đang thực hiện báo cáo', ai: 'Đã phân tích',
      trich: 'V/v báo cáo công tác an toàn, vệ sinh lao động và phòng cháy chữa cháy năm 2026',
      tomTat: 'Bưu điện tỉnh yêu cầu các phòng, trung tâm báo cáo công tác an toàn, vệ sinh lao động, phòng cháy chữa cháy năm 2026.',
      donVi: ['P-TCHC', 'TT-KTVC'],
      yc: [
        ['Công tác huấn luyện an toàn, vệ sinh lao động', 'Báo cáo số lớp và số lượt người lao động được huấn luyện.', 'Số lớp; số lượt người', ''],
        ['Công tác phòng cháy chữa cháy', 'Báo cáo kết quả kiểm tra, diễn tập phòng cháy chữa cháy, trang thiết bị.', 'Số đợt kiểm tra; số buổi diễn tập', ''],
        ['Tồn tại và giải pháp', 'Nêu tồn tại, hạn chế và giải pháp khắc phục.', '', '']
      ] },
    { so: '2041/BĐVN-TCLĐ', coQuan: 'Tổng công ty Bưu điện Việt Nam', ban: -1, nhan: 0, han: 20, tt: 'Mới tiếp nhận', ai: 'Chưa phân tích',
      trich: 'V/v báo cáo kết quả đào tạo, bồi dưỡng cán bộ năm 2026',
      tomTat: '', donVi: ['BDKV-THH', 'BDKV-DS'], yc: [] }
  ];
  const VB = [];
  dsVanBan.forEach(function (v, i) {
    const tep = taoPdf_('VB_DEMO_' + v.so.replace(/\//g, '_'), 'Số: ' + v.so + '<br>' + v.trich, [v.coQuan + ' đề nghị các đơn vị thực hiện báo cáo theo nội dung sau:'].concat(v.yc.map(function (y, k) { return (k + 1) + '. ' + y[0] + ': ' + y[1]; })), KHOA.DOCUMENT);
    const vb = them('VAN_BAN', {
      'Số văn bản': v.so, 'Ngày ban hành': N(v.ban, 0), 'Cơ quan ban hành': v.coQuan, 'Trích yếu': v.trich, 'Nội dung tóm tắt': v.tomTat,
      'Mã tệp văn bản gốc': tep.id, 'Đường dẫn văn bản gốc': tep.url, 'Ngày nhận': N(v.nhan, 0), 'Hạn báo cáo': N(v.han, 0),
      'Người tải lên': maAdmin, 'Ngày tải lên': N(v.nhan, 9), 'Trạng thái phân tích AI': v.ai, 'Trạng thái văn bản': v.tt,
      'Ghi chú': 'Dữ liệu demo DON_VI_NHAN:' + v.donVi.map(function (x) { return DV[x]; }).join(',')
    });
    vb._yc = themNhieu('YEU_CAU', v.yc.map(function (y, k) {
      return {
        'Mã văn bản': vb['Mã văn bản'], 'Mã yêu cầu cha': '', 'Số thứ tự': String(k + 1), 'Tên nội dung yêu cầu': y[0],
        'Nội dung yêu cầu nguyên văn': y[1], 'Trang nguồn': '1', 'Trích dẫn từ văn bản': y[1], 'Dữ liệu cần cung cấp': y[2],
        'Đề cương gợi ý': y[3], 'Bắt buộc thực hiện': k < 2, 'Thứ tự hiển thị': k + 1, 'Trạng thái': 'Đã xác nhận',
        'Người xác nhận': maAdmin, 'Ngày xác nhận': N(v.nhan + 1, 10)
      };
    }));
    vb._dv = v.donVi; vb._han = v.han;
    VB.push(vb);
    nhatKy(maAdmin, DV['BDT-TH'], 'Tải văn bản lên', 'Văn bản', vb['Mã văn bản'], v.so, N(v.nhan, 9));
    if (v.yc.length) {
      them('AI_JOBS', {
        'Mã văn bản': vb['Mã văn bản'], 'Mã báo cáo': '', 'Loại xử lý': 'PHAN_TICH_VAN_BAN', 'Tên mô hình AI': 'claude-opus-5-5',
        'Phiên bản hướng dẫn AI': AI_PHIEN_BAN_HUONG_DAN, 'Trạng thái xử lý': 'Hoàn thành',
        'Nội dung đầu vào': tep.ten, 'Kết quả xử lý': JSON.stringify({ tom_tat: v.tomTat, so_yeu_cau: v.yc.length }),
        'Thông báo lỗi': '', 'Thời điểm tạo': N(v.nhan, 9), 'Thời điểm hoàn thành': N(v.nhan, 9)
      });
      nhatKy(maAdmin, DV['BDT-TH'], 'AI phân tích văn bản', 'Văn bản', vb['Mã văn bản'], v.yc.length + ' yêu cầu', N(v.nhan, 9));
      nhatKy(maAdmin, DV['BDT-TH'], 'Xác nhận đề cương', 'Văn bản', vb['Mã văn bản'], '', N(v.nhan + 1, 10));
    }
  });

  /* ---------- 4. BÁO CÁO, NỘI DUNG, GIAO VIỆC, DUYỆT ---------- */
  function nhatKy(maND, maDV, hanhDong, loai, ma, chiTiet, luc) {
    them('NHAT_KY', { 'Mã người dùng': maND, 'Mã đơn vị': maDV, 'Hành động': hanhDong, 'Loại đối tượng': loai, 'Mã đối tượng': ma, 'Nội dung chi tiết': chiTiet || '', 'Thời điểm thực hiện': luc || now, 'Địa chỉ IP (nếu có)': '' });
  }
  function thongBao(maNhan, maDV, tieuDe, noiDung, loai, ma, luc, daDoc) {
    them('THONG_BAO', { 'Mã người nhận': maNhan, 'Mã đơn vị': maDV, 'Tiêu đề': tieuDe, 'Nội dung': noiDung, 'Loại thông báo': loai, 'Mã đối tượng liên quan': ma, 'Đường dẫn mở': '', 'Đã đọc': !!daDoc, 'Thời điểm tạo': luc, 'Thời điểm đọc': daDoc ? luc : '' });
  }
  function duyet(bc, maND, hanhDong, yKien, truoc, sau, luc) {
    them('DUYET_BAO_CAO', { 'Mã báo cáo': bc['Mã báo cáo'], 'Mã người duyệt': maND, 'Hành động': hanhDong, 'Ý kiến xử lý': yKien || '', 'Trạng thái trước': truoc, 'Trạng thái sau': sau, 'Ngày thực hiện': luc });
    nhatKy(maND, bc['Mã đơn vị'], hanhDong, 'Báo cáo', bc['Mã báo cáo'], yKien || '', luc);
  }

  // Nội dung mẫu theo yêu cầu; h = hệ số để số liệu mỗi đơn vị khác nhau
  const viet = function (tenYC, tenDV, h) {
    const n = function (x) { return soDemo_(Math.round(x * h)); };
    const map = {
      'Kết quả thực hiện dịch vụ hành chính công': ['Năm 2026, ' + tenDV + ' tiếp nhận ' + n(4820) + ' hồ sơ thủ tục hành chính qua dịch vụ bưu chính công ích, trả kết quả ' + n(4675) + ' hồ sơ, tỷ lệ trả đúng hạn đạt ' + (97 + h).toFixed(1).replace('.', ',') + '%. Các lĩnh vực chủ yếu: tư pháp - hộ tịch, đất đai, lao động - thương binh và xã hội.\n- Số hồ sơ tăng ' + Math.round(12 * h) + '% so với cùng kỳ năm 2025.\n- 100% bưu cục văn hóa xã có điểm tiếp nhận hồ sơ.', n(4820), 'hồ sơ'],
      'Kết quả chi trả lương hưu, trợ cấp xã hội': ['Đơn vị đã thực hiện chi trả ' + n(15230) + ' lượt lương hưu, trợ cấp bảo hiểm xã hội với tổng số tiền ' + (48.6 * h).toFixed(1).replace('.', ',') + ' tỷ đồng; chi trả tại nhà cho ' + n(1890) + ' lượt người cao tuổi, người khuyết tật. Công tác chi trả bảo đảm an toàn tuyệt đối về tiền mặt.', n(15230), 'lượt'],
      'Khó khăn, vướng mắc': ['- Nhân lực tại một số bưu cục văn hóa xã còn kiêm nhiệm nhiều việc.\n- Một số hồ sơ phải bổ sung nhiều lần do người dân chưa nắm rõ thành phần hồ sơ.\n- Hạ tầng mạng tại các xã vùng xa chưa ổn định.', '', ''],
      'Đề xuất, kiến nghị': ['- Đề nghị Tổng công ty bổ sung kinh phí đào tạo nghiệp vụ hành chính công cho giao dịch viên.\n- Đề nghị các sở, ngành tiếp tục mở rộng danh mục thủ tục tiếp nhận qua bưu chính công ích.', '', ''],
      'Kết quả chuyển đổi số': ['Trong quý IV/2026, đơn vị hỗ trợ người dân kích hoạt ' + n(2150) + ' tài khoản định danh điện tử mức 2, hỗ trợ nộp ' + n(980) + ' hồ sơ dịch vụ công trực tuyến. Mô hình "Bưu điện số - Tổ công nghệ cộng đồng" được triển khai tại 100% xã.', n(2150), 'tài khoản'],
      'Thanh toán không dùng tiền mặt': ['Tỷ lệ giao dịch không dùng tiền mặt tại bưu cục đạt ' + (41 + 6 * h).toFixed(1).replace('.', ',') + '%, tăng ' + (5.2 * h).toFixed(1).replace('.', ',') + ' điểm phần trăm so với quý III; ' + n(85) + ' điểm giao dịch chấp nhận thanh toán bằng mã QR.', '', '%'],
      'Nhiệm vụ, giải pháp quý tiếp theo': ['1. Đẩy mạnh hỗ trợ dịch vụ công trực tuyến toàn trình.\n2. Mở rộng điểm chấp nhận thanh toán bằng mã QR.\n3. Đào tạo kỹ năng số cho giao dịch viên.', '', ''],
      'Công tác huấn luyện an toàn, vệ sinh lao động': ['Tổ chức ' + n(6) + ' lớp huấn luyện an toàn, vệ sinh lao động cho ' + n(420) + ' lượt người lao động; 100% người lao động mới được huấn luyện trước khi bố trí công việc.', n(420), 'lượt người'],
      'Công tác phòng cháy chữa cháy': ['Thực hiện ' + n(4) + ' đợt kiểm tra phòng cháy chữa cháy, ' + n(2) + ' buổi diễn tập phương án chữa cháy tại chỗ; bổ sung bình chữa cháy tại kho khai thác.', '', ''],
      'Tồn tại và giải pháp': ['- Một số kho hàng còn sắp xếp chưa đúng khoảng cách an toàn.\n- Giải pháp: kiểm tra định kỳ hằng tháng, gắn trách nhiệm người đứng đầu từng tổ.', '', '']
    };
    return map[tenYC] || ['Nội dung báo cáo demo.', '', ''];
  };

  // [văn bản, đơn vị, trạng thái, số mục đã nhập, hệ số số liệu]
  const kichBan = [
    [0, 'BDKV-THH', 'APPROVED', 4, 1.0],
    [0, 'BDKV-DS', 'SUBMITTED', 4, 0.8],
    [0, 'BDKV-SS', 'IN_PROGRESS', 2, 0.9],
    [0, 'BDKV-BS', 'REVISION', 4, 0.6],
    [1, 'BDKV-THH', 'DRAFT', 0, 1.0],
    [1, 'BDKV-DS', 'IN_PROGRESS', 1, 0.85],
    [1, 'P-KHKD', 'SUBMITTED', 3, 1.6],
    [2, 'P-TCHC', 'IN_PROGRESS', 2, 1.0],
    [2, 'TT-KTVC', 'DRAFT', 0, 0.7]
  ];
  const nhanVienDV = function (maDV) {
    return dsNguoi.filter(function (m) { return DV[m[2]] === maDV && m[3] === 'NHAN_VIEN'; }).map(function (m) { return ND[m[0]]; });
  };
  const daCo = docBang_('BAO_CAO');
  kichBan.forEach(function (k, idx) {
    const vb = VB[k[0]], maDV = DV[k[1]], tt = k[2];
    if (daCo.some(function (b) { return b['Mã văn bản'] === vb['Mã văn bản'] && b['Mã đơn vị'] === maDV; })) return;
    const dv = donVi.filter(function (d) { return d['Mã đơn vị'] === maDV; })[0];
    const ld = lanhDaoDV[maDV] || maAdmin;
    const nv = nhanVienDV(maDV);
    const tao = N(-15 + idx, 8);
    const ten = 'Báo cáo ' + vb['Trích yếu'].replace(/^V\/v\s*báo cáo\s*/i, '');
    const bc = them('BAO_CAO', {
      'Mã văn bản': vb['Mã văn bản'], 'Mã đơn vị': maDV, 'Tên báo cáo': ten.charAt(0).toUpperCase() + ten.slice(1), 'Kỳ báo cáo': k[0] === 1 ? 'Quý IV năm 2026' : 'Năm 2026',
      'Người lập': ld, 'Mã lãnh đạo phụ trách': ld, 'Hạn hoàn thành': N(vb._han - 2, 0), 'Trạng thái': tt,
      'Ngày gửi duyệt': ['SUBMITTED', 'APPROVED', 'REVISION'].indexOf(tt) >= 0 ? N(-3, 15) : '',
      'Người phê duyệt': tt === 'APPROVED' ? ld : '', 'Ngày phê duyệt': tt === 'APPROVED' ? N(-1, 10) : '',
      'Phiên bản hiện tại': tt === 'APPROVED' ? 1 : 0, 'Ngày tạo': tao, 'Ngày cập nhật': N(-1, 16), 'Ghi chú': 'Dữ liệu demo'
    });
    nhatKy(ld, maDV, 'Tạo báo cáo', 'Báo cáo', bc['Mã báo cáo'], bc['Tên báo cáo'], tao);

    // Nội dung từng mục
    const mucs = themNhieu('NOI_DUNG_BAO_CAO', vb._yc.map(function (y, j) {
      const co = j < k[3];
      const v = co ? viet(y['Tên nội dung yêu cầu'], dv['Tên đơn vị'], k[4]) : ['', '', ''];
      return {
        'Mã báo cáo': bc['Mã báo cáo'], 'Mã yêu cầu': y['Mã yêu cầu'], 'Tiêu đề mục': (j + 1) + '. ' + y['Tên nội dung yêu cầu'],
        'Nội dung báo cáo': v[0], 'Số liệu': v[1], 'Đơn vị tính': v[2], 'Nguồn số liệu': co && v[1] ? 'Hệ thống báo cáo nghiệp vụ của đơn vị' : '',
        'Trạng thái minh chứng': 'Chưa có', 'Người nhập': nv[j % Math.max(nv.length, 1)] || ld, 'Người cập nhật': co ? (nv[j % Math.max(nv.length, 1)] || ld) : '',
        'Ngày cập nhật': co ? N(-4, 14) : tao, 'Phiên bản': co ? 1 + (j % 3) : 0, 'Ghi chú': ''
      };
    }));

    // Giao việc (trừ bản nháp)
    if (tt !== 'DRAFT' && nv.length) {
      themNhieu('GIAO_VIEC', mucs.map(function (m, j) {
        const ttGV = tt === 'IN_PROGRESS' ? (j < k[3] ? 'Đã hoàn thành' : (j === k[3] ? 'Đang thực hiện' : 'Đã giao')) : (tt === 'REVISION' ? 'Đang thực hiện' : 'Đã hoàn thành');
        return {
          'Mã báo cáo': bc['Mã báo cáo'], 'Mã yêu cầu': m['Mã yêu cầu'], 'Mã người được giao': m['Người nhập'], 'Mã người giao': ld,
          'Nội dung nhiệm vụ': 'Chuẩn bị nội dung và số liệu mục "' + m['Tiêu đề mục'] + '"', 'Mức độ ưu tiên': j === 0 ? 'Cao' : (tt === 'REVISION' ? 'Khẩn' : 'Bình thường'),
          'Thời hạn': N(vb._han - 3, 0), 'Trạng thái': ttGV, 'Ngày hoàn thành': ttGV === 'Đã hoàn thành' ? N(-4, 16) : '', 'Ghi chú': ''
        };
      }));
      nv.forEach(function (id) { thongBao(id, maDV, 'Bạn được giao nhiệm vụ mới', bc['Tên báo cáo'], 'GIAO_VIEC', bc['Mã báo cáo'], N(-10 + idx * 0.1, 9), tt !== 'IN_PROGRESS'); });
      nhatKy(ld, maDV, 'Giao nhiệm vụ', 'Báo cáo', bc['Mã báo cáo'], mucs.length + ' mục', N(-10, 9));
    }

    // Lịch sử duyệt
    const nguoiGui = nv[0] || ld;
    if (tt === 'APPROVED') {
      duyet(bc, nguoiGui, 'Gửi duyệt', 'Kính trình lãnh đạo xem xét.', 'IN_PROGRESS', 'SUBMITTED', N(-5, 15));
      duyet(bc, ld, 'Yêu cầu chỉnh sửa', 'Bổ sung so sánh số liệu cùng kỳ năm trước tại mục 1.', 'SUBMITTED', 'REVISION', N(-4, 9));
      duyet(bc, nguoiGui, 'Gửi duyệt', 'Đã bổ sung theo ý kiến chỉ đạo.', 'REVISION', 'SUBMITTED', N(-3, 15));
      duyet(bc, ld, 'Phê duyệt', 'Đồng ý. Xuất Word gửi Bưu điện tỉnh tổng hợp.', 'SUBMITTED', 'APPROVED', N(-1, 10));
      them('PHIEN_BAN_BAO_CAO', {
        'Mã báo cáo': bc['Mã báo cáo'], 'Số phiên bản': 1, 'Loại phiên bản': 'APPROVED', 'Mã tệp Word': '', 'Đường dẫn tệp Word': '',
        'Nội dung chụp tại thời điểm lưu': chupNoiDung_(bc['Mã báo cáo']), 'Người tạo phiên bản': ld, 'Thời điểm tạo': N(-1, 10), 'Ghi chú': 'Phiên bản phê duyệt (demo)'
      });
      thongBao(nguoiGui, maDV, 'Báo cáo cần chỉnh sửa', 'Bổ sung so sánh số liệu cùng kỳ năm trước tại mục 1.', 'CAN_SUA', bc['Mã báo cáo'], N(-4, 9), true);
      thongBao(nguoiGui, maDV, 'Báo cáo đã được phê duyệt', bc['Tên báo cáo'], 'DA_DUYET', bc['Mã báo cáo'], N(-1, 10), false);
      // Minh chứng
      const tep = taoPdf_('MC_DEMO_' + bc['Mã báo cáo'] + '_so_lieu_HCC', 'Bảng tổng hợp hồ sơ hành chính công năm 2026', ['Tổng hợp số liệu theo từng xã (demo).'], KHOA.EVIDENCE);
      them('MINH_CHUNG', { 'Mã báo cáo': bc['Mã báo cáo'], 'Mã nội dung': mucs[0]['Mã nội dung'], 'Tên tệp': tep.ten, 'Mã tệp trên Drive': tep.id, 'Đường dẫn tệp': tep.url, 'Loại tệp': 'PDF', 'Người tải lên': mucs[0]['Người nhập'], 'Ngày tải lên': N(-4, 15), 'Mô tả': 'Bảng tổng hợp số liệu hồ sơ theo xã' });
      capNhatDong_('NOI_DUNG_BAO_CAO', mucs[0]['Mã nội dung'], { 'Trạng thái minh chứng': 'Có minh chứng' });
    } else if (tt === 'SUBMITTED') {
      duyet(bc, nguoiGui, 'Gửi duyệt', 'Kính trình lãnh đạo xem xét, phê duyệt.', 'IN_PROGRESS', 'SUBMITTED', N(-3, 15));
      thongBao(ld, maDV, 'Báo cáo chờ duyệt', bc['Tên báo cáo'] + ' (' + bc['Mã báo cáo'] + ')', 'CHO_DUYET', bc['Mã báo cáo'], N(-3, 15), false);
      if (k[1] === 'BDKV-DS') {
        const tep = taoPdf_('MC_DEMO_' + bc['Mã báo cáo'] + '_chi_tra', 'Bảng kê chi trả lương hưu năm 2026', ['Số liệu chi trả theo tháng (demo).'], KHOA.EVIDENCE);
        them('MINH_CHUNG', { 'Mã báo cáo': bc['Mã báo cáo'], 'Mã nội dung': mucs[1]['Mã nội dung'], 'Tên tệp': tep.ten, 'Mã tệp trên Drive': tep.id, 'Đường dẫn tệp': tep.url, 'Loại tệp': 'PDF', 'Người tải lên': mucs[1]['Người nhập'], 'Ngày tải lên': N(-4, 10), 'Mô tả': 'Bảng kê chi trả theo tháng' });
        capNhatDong_('NOI_DUNG_BAO_CAO', mucs[1]['Mã nội dung'], { 'Trạng thái minh chứng': 'Có minh chứng' });
      }
    } else if (tt === 'REVISION') {
      duyet(bc, nguoiGui, 'Gửi duyệt', 'Kính trình lãnh đạo xem xét.', 'IN_PROGRESS', 'SUBMITTED', N(-3, 15));
      duyet(bc, ld, 'Yêu cầu chỉnh sửa', 'Mục 2 thiếu số liệu chi trả tại nhà; mục 4 kiến nghị cần cụ thể hơn.', 'SUBMITTED', 'REVISION', N(-2, 9));
      thongBao(nguoiGui, maDV, 'Báo cáo cần chỉnh sửa', 'Mục 2 thiếu số liệu chi trả tại nhà; mục 4 kiến nghị cần cụ thể hơn.', 'CAN_SUA', bc['Mã báo cáo'], N(-2, 9), false);
    }
    if (tt === 'IN_PROGRESS' && k[3] > 0) {
      them('AI_JOBS', {
        'Mã văn bản': vb['Mã văn bản'], 'Mã báo cáo': bc['Mã báo cáo'], 'Loại xử lý': 'HO_TRO_VIET_VIET', 'Tên mô hình AI': 'claude-opus-5-5',
        'Phiên bản hướng dẫn AI': AI_PHIEN_BAN_HUONG_DAN, 'Trạng thái xử lý': 'Hoàn thành',
        'Nội dung đầu vào': mucs[0]['Tiêu đề mục'], 'Kết quả xử lý': 'Gợi ý nội dung cho mục ' + mucs[0]['Tiêu đề mục'] + ' (demo)', 'Thông báo lỗi': '',
        'Thời điểm tạo': N(-5, 10), 'Thời điểm hoàn thành': N(-5, 10)
      });
    }
  });

  /* ---------- 5. MẪU WORD, CẤU HÌNH, NHẬT KÝ ĐĂNG NHẬP ---------- */
  if (!docBang_('MAU_WORD').some(function (m) { return m['Tên mẫu'] === 'Mẫu báo cáo theo Nghị định 30/2020/NĐ-CP (xuất trực tiếp DOCX)'; })) {
    them('MAU_WORD', {
      'Tên mẫu': 'Mẫu báo cáo theo Nghị định 30/2020/NĐ-CP (xuất trực tiếp DOCX)', 'Loại đơn vị áp dụng': 'Tất cả', 'Mã tệp mẫu trên Drive': '',
      'Đường dẫn tệp mẫu': '', 'Mẫu mặc định': false, 'Trạng thái': 'Tham khảo', 'Ngày cập nhật': now, 'Người cập nhật': 'DEMO'
    });
  }
  if (!layCauHinh_('Thông báo đăng nhập', '')) datCauHinh_('Thông báo đăng nhập', 'Hệ thống đang chạy dữ liệu demo. Hạn nộp báo cáo dịch vụ hành chính công năm 2026: trước ngày ' + Utilities.formatDate(N(3), Session.getScriptTimeZone(), 'dd/MM/yyyy') + '.', 'Thông báo hiện trên màn hình đăng nhập', 'DEMO');
  dsNguoi.slice(0, 8).forEach(function (m, i) { nhatKy(ND[m[0]], DV[m[2]], 'Đăng nhập', 'Tài khoản', ND[m[0]], '', N(-(i % 3), 7 + i)); });

  /* ---------- Ghi nhận + in kết quả ---------- */
  props.setProperty(DEMO_KHOA.MA, JSON.stringify(ghiNhan));
  props.setProperty(DEMO_KHOA.DA_TAO, Utilities.formatDate(now, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'));

  Logger.log('================ ĐÃ TẠO DỮ LIỆU DEMO ================');
  Object.keys(ghiNhan).forEach(function (k) { if (k !== '_TEP') Logger.log(k + ': thêm ' + ghiNhan[k].length + ' dòng'); });
  if (ghiNhan._TEP) Logger.log('Tệp PDF demo trên Drive: ' + ghiNhan._TEP.length);
  if (taiKhoanMoi.length) {
    Logger.log('---- TÀI KHOẢN DEMO (cùng một mật khẩu, CHỈ HIỆN MỘT LẦN): ' + matKhauDemo + ' ----');
    taiKhoanMoi.forEach(function (m) { Logger.log(m[3] + ' | ' + m[0] + ' | ' + m[1] + ' | ' + m[2]); });
  }
  Logger.log('Tài khoản admin, gd.thieuhoa, nv.thieuhoa (nếu đã có) giữ nguyên mật khẩu cũ.');
  return true;
}

/** Xóa toàn bộ dữ liệu demo (chỉ các dòng do taoDuLieuDemo tạo ra) */
function xoaDuLieuDemo() {
  const props = PropertiesService.getScriptProperties();
  const ghiNhan = JSON.parse(props.getProperty(DEMO_KHOA.MA) || '{}');
  let tong = 0;
  Object.keys(ghiNhan).forEach(function (ten) {
    if (ten === '_TEP') {
      ghiNhan._TEP.forEach(function (id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} });
      return;
    }
    const can = {}; ghiNhan[ten].forEach(function (m) { can[m] = true; });
    const sh = sheet_(ten);
    const col = tieuDe_(ten).indexOf(KHOA_CHINH[ten][0]);
    const last = sh.getLastRow();
    if (col < 0 || last < 2) return;
    const vals = sh.getRange(2, col + 1, last - 1, 1).getValues();
    voiKhoa_(function () {
      for (let i = vals.length - 1; i >= 0; i--) if (can[vals[i][0]]) { sh.deleteRow(i + 2); tong++; }
    });
  });
  // Xóa thêm các dòng người dùng tạo ra khi thao tác trên dữ liệu demo (duyệt, thông báo, nhật ký, phiên bản...)
  const maDemo = {};
  ['VAN_BAN', 'BAO_CAO', 'NGUOI_DUNG', 'YEU_CAU', 'NOI_DUNG_BAO_CAO'].forEach(function (t) { (ghiNhan[t] || []).forEach(function (m) { maDemo[m] = true; }); });
  const cotLienKet = ['Mã báo cáo', 'Mã văn bản', 'Mã đối tượng', 'Mã đối tượng liên quan', 'Mã người nhận', 'Mã người dùng', 'Mã nội dung'];
  ['YEU_CAU', 'BAO_CAO', 'NOI_DUNG_BAO_CAO', 'GIAO_VIEC', 'MINH_CHUNG', 'DUYET_BAO_CAO', 'NHAT_KY', 'AI_JOBS', 'THONG_BAO', 'PHIEN_BAN_BAO_CAO'].forEach(function (ten) {
    const sh = sheet_(ten), last = sh.getLastRow();
    if (last < 2 || !Object.keys(maDemo).length) return;
    const tde = tieuDe_(ten);
    const cot = cotLienKet.map(function (c) { return tde.indexOf(c); }).filter(function (i) { return i >= 0; });
    const vals = sh.getRange(2, 1, last - 1, tde.length).getValues();
    voiKhoa_(function () {
      for (let i = vals.length - 1; i >= 0; i--) if (cot.some(function (c) { return maDemo[vals[i][c]]; })) { sh.deleteRow(i + 2); tong++; }
    });
  });
  // Bỏ liên kết người đứng đầu trỏ tới tài khoản demo đã xóa
  const conLai = {}; docBang_('NGUOI_DUNG').forEach(function (u) { conLai[u['Mã người dùng']] = true; });
  docBang_('DON_VI').forEach(function (d) { if (d['Mã người đứng đầu'] && !conLai[d['Mã người đứng đầu']]) capNhatDong_('DON_VI', d['Mã đơn vị'], { 'Mã người đứng đầu': '', 'Tên người đứng đầu': '' }); });
  props.deleteProperty(DEMO_KHOA.MA);
  props.deleteProperty(DEMO_KHOA.DA_TAO);
  Logger.log('Đã xóa ' + tong + ' dòng dữ liệu demo' + (ghiNhan._TEP ? ' và ' + ghiNhan._TEP.length + ' tệp PDF demo (vào Thùng rác Drive).' : '.'));
}

/** Định dạng số kiểu Việt Nam: 4820 -> 4.820 */
function soDemo_(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

/** Kiểm tra đã có đủ 16 Sheet và đủ cột theo CAU_TRUC_SHEET chưa */
function cauTrucDayDu_() {
  if (!CAU_TRUC_SHEET.NHAN_SU || !CAU_TRUC_SHEET.PHIEN_BAN_BAO_CAO) throw new Error('Tệp Config.gs đang là bản cũ (thiếu Sheet NHAN_SU). Hãy dán lại Config.gs bản mới từ GitHub rồi chạy lại.');
  const id = PropertiesService.getScriptProperties().getProperty(KHOA.SPREADSHEET);
  if (!id) return false;
  let ss;
  try { ss = ss_(); } catch (e) { return false; }
  return Object.keys(CAU_TRUC_SHEET).every(function (ten) {
    const sh = ss.getSheetByName(ten);
    if (!sh || sh.getLastColumn() === 0) return false;
    const co = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    return CAU_TRUC_SHEET[ten].every(function (c) { return co.indexOf(c) >= 0; });
  });
}
