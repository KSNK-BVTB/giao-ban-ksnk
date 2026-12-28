import { type GiaoBanKSNK, type GiaoBanNhaSach } from '../types'
import { formatDatePartsVN } from './date-utils'

export const HOSPITAL_PARENT_ORG = 'SỞ Y TẾ NGHỆ AN'
export const HOSPITAL_NAME = 'BỆNH VIỆN ĐA KHOA KHU VỰC TÂY BẮC TỈNH NGHỆ AN'

/**
 * Escape ký tự đặc biệt HTML để chống vỡ định dạng Word và HTML injection.
 */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return ''
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Chỉ cho phép ảnh chữ ký base64 PNG/JPG/WebP hợp lệ hoặc URL HTTPS.
 */
export function sanitizeSignatureUrl(url?: string): string {
  if (!url) return ''
  const trimmed = url.trim()
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed
  }
  if (/^https:\/\//i.test(trimmed)) {
    return escapeHtml(trimmed)
  }
  return ''
}

function triggerDownload(content: string, filename: string) {
  const blob = new Blob(['\ufeff' + content], {
    type: 'application/msword;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const WORD_STYLES = `
  <style>
    @page Section1 {
      size: 595.3pt 841.9pt; /* Khổ A4 chuẩn */
      margin: 56.7pt 56.7pt 56.7pt 70.85pt; /* Trên 2cm, Dưới 2cm, Phải 2cm, Trái 2.5cm chuẩn NĐ 30 */
      mso-header-margin: 36pt;
      mso-footer-margin: 36pt;
      mso-paper-source: 0;
    }
    div.Section1 { page: Section1; }
    body {
      font-family: 'Times New Roman', Times, serif;
      font-size: 13pt;
      line-height: 1.35;
      color: #000000;
    }
    table.data-table {
      border-collapse: collapse;
      width: 100%;
      margin-top: 8pt;
      margin-bottom: 8pt;
    }
    table.data-table th, table.data-table td {
      border: 1pt solid #000000;
      padding: 5pt 7pt;
      font-size: 12pt;
      vertical-align: middle;
      font-family: 'Times New Roman', Times, serif;
    }
    table.data-table th {
      background-color: #f2f2f2;
      font-weight: bold;
      text-align: center;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12pt;
    }
    .header-table td {
      border: none;
      vertical-align: top;
      text-align: center;
      padding: 2pt;
      font-family: 'Times New Roman', Times, serif;
    }
    .main-title {
      text-align: center;
      font-size: 15pt;
      font-weight: bold;
      text-transform: uppercase;
      margin-top: 14pt;
      margin-bottom: 3pt;
    }
    .sub-title {
      text-align: center;
      font-size: 12pt;
      font-style: italic;
      margin-bottom: 14pt;
    }
    .draft-banner {
      text-align: center;
      font-size: 11pt;
      font-weight: bold;
      color: #b45309;
      margin-bottom: 10pt;
    }
    .section-heading {
      font-size: 13pt;
      font-weight: bold;
      text-transform: uppercase;
      margin-top: 12pt;
      margin-bottom: 4pt;
    }
    .content-p {
      margin-top: 3pt;
      margin-bottom: 3pt;
      text-align: justify;
    }
  </style>
`

export function buildKSNKWordHtml(session: GiaoBanKSNK): string {
  const { day, month, year } = formatDatePartsVN(session.meetingDate)
  const vstRate = session.toGiamSat.veSinhTayCacKhoa.rate
  const cameraRate = session.toGiamSat.veSinhTayGMHSQuaCamera.rate
  const pmRate = session.toGiamSat.veSinhPhongMo.rate
  const isApproved = session.status === 'approved'
  const safeSigUrl = isApproved ? sanitizeSignatureUrl(session.signature?.signatureDataUrl) : ''
  const hostDisplay = session.hostName?.trim()
    ? escapeHtml(session.hostName)
    : '<i>(Chưa chọn người chủ trì)</i>'
  const signerRoleDisplay = isApproved
    ? escapeHtml(session.signature?.roleTitle || 'TRƯỞNG KHOA KIỂM SOÁT NHIỄM KHUẨN')
    : 'NGƯỜI CHỦ TRÌ PHIÊN HỌP'
  const signerNameDisplay =
    isApproved && session.signature?.signedBy
      ? escapeHtml(session.signature.signedBy)
      : session.hostName?.trim()
        ? escapeHtml(session.hostName)
        : '<i>(Chưa ký duyệt)</i>'

  return `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>Biên bản giao ban - ${escapeHtml(session.sessionCode)}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->
      ${WORD_STYLES}
    </head>
    <body>
      <div class="Section1">
        <!-- Quốc hiệu & Đơn vị -->
        <table class="header-table">
          <tr>
            <td style="width: 48%;">
              <div style="font-size: 11pt; text-transform: uppercase;">${escapeHtml(HOSPITAL_PARENT_ORG)}</div>
              <div style="font-size: 11pt; font-weight: bold; text-transform: uppercase;">${escapeHtml(HOSPITAL_NAME)}</div>
              <div style="font-size: 11pt; font-weight: bold; text-transform: uppercase; text-decoration: underline;">KHOA KIỂM SOÁT NHIỄM KHUẨN</div>
              <div style="font-size: 11pt; margin-top: 4pt;">Số: ${escapeHtml(session.weekNumber)}/BB-GB-KSNK</div>
            </td>
            <td style="width: 52%;">
              <div style="font-size: 11pt; font-weight: bold; text-transform: uppercase;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
              <div style="font-size: 12pt; font-weight: bold; text-decoration: underline;">Độc lập - Tự do - Hạnh phúc</div>
              <div style="font-size: 12pt; font-style: italic; margin-top: 6pt;">Ngày ${escapeHtml(day)} tháng ${escapeHtml(month)} năm ${escapeHtml(year)}</div>
            </td>
          </tr>
        </table>

        <!-- Tiêu đề -->
        <div class="main-title">BIÊN BẢN GIAO BAN TUẦN KHOA KIỂM SOÁT NHIỄM KHUẨN</div>
        <div class="sub-title">(Tuần thứ ${escapeHtml(session.weekNumber)} / Năm ${escapeHtml(session.year)} • Mã phiên: ${escapeHtml(session.sessionCode)})</div>
        ${isApproved ? '' : '<div class="draft-banner">(BẢN NHÁP — CHƯA PHÊ DUYỆT)</div>'}

        <!-- I. THÔNG TIN PHIÊN HỌP -->
        <div class="section-heading">I. THÔNG TIN PHIÊN HỌP</div>
        <p class="content-p">• <b>Thời gian họp:</b> Ngày ${escapeHtml(day)}/${escapeHtml(month)}/${escapeHtml(year)}</p>
        <p class="content-p">• <b>Người chủ trì:</b> ${hostDisplay}</p>
        <p class="content-p">• <b>Quân số tham dự:</b> Có mặt: <b>${escapeHtml(session.attendeesCount)}</b> đồng chí; Vắng: <b>${escapeHtml(session.absentCount)}</b> đồng chí ${
          session.absentCount > 0 && session.absentNames
            ? `(Lý do: ${escapeHtml(session.absentNames)})`
            : ''
        }</p>

        <!-- II. BÁO CÁO CÔNG TÁC CÁC TỔ -->
        <div class="section-heading">II. BÁO CÁO CÔNG TÁC CHUYÊN MÔN CÁC TỔ TRONG TUẦN</div>
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 6%;">STT</th>
              <th style="width: 50%;">Nội Dung Báo Cáo / Chỉ Số Giám Sát</th>
              <th style="width: 14%;">Đơn Vị</th>
              <th style="width: 15%;">Số Lượng / Tỷ Lệ</th>
              <th style="width: 15%;">Ghi Chú</th>
            </tr>
          </thead>
          <tbody>
            <!-- 1. Tổ Giám sát -->
            <tr style="background-color: #f9f9f9; font-weight: bold;">
              <td style="text-align: center;">1</td>
              <td colspan="4">TỔ GIÁM SÁT</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Giám sát vệ sinh tay các khoa lâm sàng</td>
              <td style="text-align: center;">Lượt</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toGiamSat.veSinhTayCacKhoa.reached)} / ${escapeHtml(session.toGiamSat.veSinhTayCacKhoa.total)} (${vstRate.toFixed(1)}%)</td>
              <td style="text-align: center;">Đạt chuẩn</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Giám sát vệ sinh tay khoa GMHS (qua Camera)</td>
              <td style="text-align: center;">Lượt</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toGiamSat.veSinhTayGMHSQuaCamera.reached)} / ${escapeHtml(session.toGiamSat.veSinhTayGMHSQuaCamera.total)} (${cameraRate.toFixed(1)}%)</td>
              <td style="text-align: center;">Đạt chuẩn</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Vệ sinh phòng mổ</td>
              <td style="text-align: center;">Lượt</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toGiamSat.veSinhPhongMo.reached)} / ${escapeHtml(session.toGiamSat.veSinhPhongMo.total)} (${pmRate.toFixed(1)}%)</td>
              <td style="text-align: center;">Đạt chuẩn</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Số ca Nhiễm khuẩn bệnh viện (NKBV) phát hiện</td>
              <td style="text-align: center;">Ca</td>
              <td style="text-align: center; font-weight: bold; color: ${session.toGiamSat.caNKBV > 0 ? '#b91c1c' : '#000'};">${escapeHtml(session.toGiamSat.caNKBV)}</td>
              <td style="text-align: center;">${session.toGiamSat.caNKBV === 0 ? 'Trong giới hạn' : 'Đang giám sát'}</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Tổng dọn vệ sinh khoa / Khử khuẩn buồng bệnh</td>
              <td style="text-align: center;">Lượt / Buồng</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toGiamSat.tongDonVeSinhKhoa)} / ${escapeHtml(session.toGiamSat.khuKhuanCacKhoa)}</td>
              <td style="text-align: center;">Định kỳ</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Số lượt bệnh nhân tắm trước phẫu thuật</td>
              <td style="text-align: center;">Lượt</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toGiamSat.tamTruocPhauThuat)}</td>
              <td style="text-align: center;">Đạt chuẩn bị mổ</td>
            </tr>
            ${
              session.toGiamSat.otherIssues
                ? `<tr style="background-color: #fafafa; font-style: italic;">
                    <td style="text-align: center;">*</td>
                    <td colspan="4"><b>Vấn đề khác của Tổ Giám sát:</b> ${escapeHtml(session.toGiamSat.otherIssues)}</td>
                  </tr>`
                : ''
            }

            <!-- 2. Tổ Khử khuẩn -->
            <tr style="background-color: #f9f9f9; font-weight: bold;">
              <td style="text-align: center;">2</td>
              <td colspan="4">TỔ KHỬ KHUẨN – TIỆT KHUẨN</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Số bộ nội soi mềm/cứng đã xử lý tiệt khuẩn</td>
              <td style="text-align: center;">Bộ</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toKhuKhuan.noiSoi)}</td>
              <td style="text-align: center;">Đúng quy trình</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Số bộ dụng cụ không chịu nhiệt (Plasma/Hóa chất)</td>
              <td style="text-align: center;">Bộ</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toKhuKhuan.khongChiuNhiet)}</td>
              <td style="text-align: center;">Đúng quy trình</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Dụng cụ chịu nhiệt hấp sấy (Đồ vải / Đồ sắt)</td>
              <td style="text-align: center;">Bộ / Gói</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toKhuKhuan.chiuNhietDoVai)} / ${escapeHtml(session.toKhuKhuan.chiuNhietDoSắt)}</td>
              <td style="text-align: center;">Nhiệt cao</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Dụng cụ khử khuẩn mức độ cao</td>
              <td style="text-align: center;">Bộ</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toKhuKhuan.mucDoCao)}</td>
              <td style="text-align: center;">Đúng quy trình</td>
            </tr>
            ${
              session.toKhuKhuan.otherIssues
                ? `<tr style="background-color: #fafafa; font-style: italic;">
                    <td style="text-align: center;">*</td>
                    <td colspan="4"><b>Vấn đề khác của Tổ Khử khuẩn:</b> ${escapeHtml(session.toKhuKhuan.otherIssues)}</td>
                  </tr>`
                : ''
            }

            <!-- 3. Tổ Đồ vải -->
            <tr style="background-color: #f9f9f9; font-weight: bold;">
              <td style="text-align: center;">3</td>
              <td colspan="4">TỔ ĐỒ VẢI & GIẶT LÀ</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Hóa chất Javen tiêu hao</td>
              <td style="text-align: center;">Lít</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toDoVai.javenLit)}</td>
              <td style="text-align: center;">Tiêu hao tuần</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Giấy vệ sinh cấp phát ra các khoa</td>
              <td style="text-align: center;">Cuộn/Gói</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toDoVai.giayPhatRa)}</td>
              <td style="text-align: center;">Định kỳ</td>
            </tr>
            ${
              session.toDoVai.otherIssues
                ? `<tr style="background-color: #fafafa; font-style: italic;">
                    <td style="text-align: center;">*</td>
                    <td colspan="4"><b>Vấn đề khác của Tổ Đồ vải:</b> ${escapeHtml(session.toDoVai.otherIssues)}</td>
                  </tr>`
                : ''
            }

            <!-- 4. Tổ Xử lý chất thải -->
            <tr style="background-color: #f9f9f9; font-weight: bold;">
              <td style="text-align: center;">4</td>
              <td colspan="4">TỔ XỬ LÝ CHẤT THẢI & VỆ SINH MÔI TRƯỜNG</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Chất thải sinh hoạt bàn giao công ty môi trường</td>
              <td style="text-align: center;">Chuyến / Kg</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toChatThai.chatThaiSinhHoat.chuyen)} chuyến</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toChatThai.chatThaiSinhHoat.kg.toLocaleString('vi-VN'))} kg</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Chất thải lây nhiễm nguy hại bàn giao xử lý</td>
              <td style="text-align: center;">Chuyến / Kg</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toChatThai.chatThaiNguyHai.chuyen)} chuyến</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toChatThai.chatThaiNguyHai.kg.toLocaleString('vi-VN'))} kg</td>
            </tr>
            <tr>
              <td style="text-align: center;">-</td>
              <td>Sự cố tắc nhà vệ sinh (Đã xử lý / Tổng số)</td>
              <td style="text-align: center;">Vụ</td>
              <td style="text-align: center; font-weight: bold;">${escapeHtml(session.toChatThai.nhaVeSinhTac.daXuLy)} / ${escapeHtml(session.toChatThai.nhaVeSinhTac.tongSo)}</td>
              <td style="text-align: center;">${session.toChatThai.nhaVeSinhTac.tongSo === session.toChatThai.nhaVeSinhTac.daXuLy ? 'Đã xử lý 100%' : 'Còn tồn đọng'}</td>
            </tr>
            ${
              session.toChatThai.otherIssues
                ? `<tr style="background-color: #fafafa; font-style: italic;">
                    <td style="text-align: center;">*</td>
                    <td colspan="4"><b>Vấn đề khác của Tổ Chất thải:</b> ${escapeHtml(session.toChatThai.otherIssues)}</td>
                  </tr>`
                : ''
            }
          </tbody>
        </table>

        <!-- III. NHẬN XÉT -->
        <div class="section-heading">III. Ý KIẾN NHẬN XÉT & CHỈ ĐẠO CỦA CHỦ TRÌ PHIÊN HỌP</div>
        <div style="margin-left: 15pt; white-space: pre-line; line-height: 1.5; text-align: justify;">
${escapeHtml(session.nhanXet || session.issues || 'Các tổ thực hiện nghiêm túc nhiệm vụ chuyên môn theo kế hoạch đề ra.')}
        </div>

        <!-- IV. CHỮ KÝ -->
        <table class="header-table" style="margin-top: 25pt; page-break-inside: avoid;">
          <tr>
            <td style="width: 50%;"></td>
            <td style="width: 50%; text-align: center;">
              <div style="font-size: 12pt; font-weight: bold; text-transform: uppercase;">
                ${signerRoleDisplay}
              </div>
              <div style="font-size: 11pt; font-style: italic; margin-bottom: 6pt;">${isApproved ? '(Ký điện tử xác nhận)' : '(Chưa ký duyệt)'}</div>
              <div style="height: 75pt; margin: 4pt 0;">
                ${
                  safeSigUrl
                    ? `<img src="${safeSigUrl}" width="160" height="70" style="object-fit: contain;" />`
                    : `<div style="font-style: italic; color: #888; padding-top: 20pt;">${isApproved ? '(Đã ký duyệt điện tử)' : '(Chưa phê duyệt)'}</div>`
                }
              </div>
              <div style="font-size: 13pt; font-weight: bold;">
                ${signerNameDisplay}
              </div>
            </td>
          </tr>
        </table>
      </div>
    </body>
    </html>
  `
}

/**
 * Xuất Biên bản Giao ban Khoa KSNK sang file Word (.doc)
 */
export function exportGiaoBanKSNKToWord(session: GiaoBanKSNK) {
  const html = buildKSNKWordHtml(session)
  triggerDownload(
    html,
    `Bien-ban-giao-ban-KSNK_Tuan-${String(session.weekNumber).padStart(2, '0')}_${session.year}.doc`
  )
}

export function buildNhaSachWordHtml(session: GiaoBanNhaSach): string {
  const { day, month, year } = formatDatePartsVN(session.meetingDate)
  const rankingListB = session.rankingListB || []
  const isApproved = session.status === 'approved'
  const safeSigUrl = isApproved ? sanitizeSignatureUrl(session.signature?.signatureDataUrl) : ''
  const hostDisplay = session.hostName?.trim()
    ? escapeHtml(session.hostName)
    : '<i>(Chưa chọn người chủ trì)</i>'
  const signerRoleDisplay = isApproved
    ? escapeHtml(session.signature?.roleTitle || 'LÃNH ĐẠO KHOA / TỔ TRƯỞNG NHÀ SẠCH')
    : 'NGƯỜI CHỦ TRÌ PHIÊN HỌP'
  const signerNameDisplay =
    isApproved && session.signature?.signedBy
      ? escapeHtml(session.signature.signedBy)
      : session.hostName?.trim()
        ? escapeHtml(session.hostName)
        : '<i>(Chưa ký duyệt)</i>'

  return `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>Biên bản giao ban Tổ Nhà Sạch - Tháng ${escapeHtml(session.month)}/${escapeHtml(session.year)}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->
      ${WORD_STYLES}
    </head>
    <body>
      <div class="Section1">
        <!-- Quốc hiệu & Đơn vị -->
        <table class="header-table">
          <tr>
            <td style="width: 48%;">
              <div style="font-size: 11pt; text-transform: uppercase;">${escapeHtml(HOSPITAL_PARENT_ORG)}</div>
              <div style="font-size: 11pt; font-weight: bold; text-transform: uppercase;">${escapeHtml(HOSPITAL_NAME)}</div>
              <div style="font-size: 11pt; font-weight: bold; text-transform: uppercase; text-decoration: underline;">KHOA KSNK - TỔ NHÀ SẠCH</div>
              <div style="font-size: 11pt; margin-top: 4pt;">Số: ${escapeHtml(session.month)}/BB-GB-NS</div>
            </td>
            <td style="width: 52%;">
              <div style="font-size: 11pt; font-weight: bold; text-transform: uppercase;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
              <div style="font-size: 12pt; font-weight: bold; text-decoration: underline;">Độc lập - Tự do - Hạnh phúc</div>
              <div style="font-size: 12pt; font-style: italic; margin-top: 6pt;">Ngày ${escapeHtml(day)} tháng ${escapeHtml(month)} năm ${escapeHtml(year)}</div>
            </td>
          </tr>
        </table>

        <!-- Tiêu đề -->
        <div class="main-title">BIÊN BẢN GIAO BAN VÀ XẾP LOẠI THI ĐUA TỔ NHÀ SẠCH</div>
        <div class="sub-title">(Kỳ họp Tháng ${escapeHtml(session.month)} / Năm ${escapeHtml(session.year)} • Mã phiên: ${escapeHtml(session.sessionCode)})</div>
        ${isApproved ? '' : '<div class="draft-banner">(BẢN NHÁP — CHƯA PHÊ DUYỆT)</div>'}

        <!-- I. THÔNG TIN PHIÊN HỌP -->
        <div class="section-heading">I. THÔNG TIN HÀNH CHÍNH</div>
        <p class="content-p">• <b>Thời gian họp:</b> Ngày ${escapeHtml(day)}/${escapeHtml(month)}/${escapeHtml(year)}</p>
        <p class="content-p">• <b>Người chủ trì:</b> ${hostDisplay}</p>
        <p class="content-p">• <b>Quân số tham dự:</b> Có mặt: <b>${escapeHtml(session.attendeesCount)}</b> đồng chí; Vắng: <b>${escapeHtml(session.absentCount)}</b> đồng chí ${
          session.absentCount > 0 && session.absentNames
            ? `(Lý do: ${escapeHtml(session.absentNames)})`
            : ''
        }</p>

        <!-- II. ĐÁNH GIÁ THI ĐUA & XẾP LOẠI B -->
        <div class="section-heading">II. ĐÁNH GIÁ THI ĐUA CHUYÊN CẦN & DANH SÁCH XẾP LOẠI B</div>
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 8%;">STT</th>
              <th style="width: 32%;">Họ Và Tên</th>
              <th style="width: 15%;">Điểm Thi Đua</th>
              <th style="width: 15%;">Xếp Loại</th>
              <th style="width: 30%;">Lý Do Vi Phạm / Nhắc Nhở</th>
            </tr>
          </thead>
          <tbody>
            ${
              rankingListB.length > 0
                ? rankingListB
                    .map(
                      (item, idx) => `
                    <tr>
                      <td style="text-align: center;">${idx + 1}</td>
                      <td style="font-weight: bold;">${escapeHtml(item.fullName)}</td>
                      <td style="text-align: center; font-weight: bold; color: #d97706;">${escapeHtml(item.score)}</td>
                      <td style="text-align: center; font-weight: bold; color: #b45309;">Loại B</td>
                      <td>${escapeHtml(item.reason)}</td>
                    </tr>
                  `
                    )
                    .join('')
                : `<tr><td colspan="5" style="text-align: center; font-style: italic; padding: 10pt;">100% nhân viên hoàn thành tốt nhiệm vụ, không có cá nhân bị xếp loại B trong tháng.</td></tr>`
            }
          </tbody>
        </table>
        ${
          session.otherIssues
            ? `<p class="content-p" style="margin-top: 6pt;">• <b>Các vấn đề khác trong tháng:</b> ${escapeHtml(session.otherIssues)}</p>`
            : ''
        }

        <!-- III. NHẬN XÉT -->
        <div class="section-heading">III. Ý KIẾN NHẬN XÉT & CHỈ ĐẠO CỦA CHỦ TRÌ</div>
        <div style="margin-left: 15pt; white-space: pre-line; line-height: 1.5; text-align: justify;">
${escapeHtml(session.nhanXet || session.issues || 'Duy trì tốt công tác vệ sinh buồng bệnh, thu gom rác đúng quy định.')}
        </div>

        <!-- IV. CHỮ KÝ -->
        <table class="header-table" style="margin-top: 25pt; page-break-inside: avoid;">
          <tr>
            <td style="width: 50%;"></td>
            <td style="width: 50%; text-align: center;">
              <div style="font-size: 12pt; font-weight: bold; text-transform: uppercase;">
                ${signerRoleDisplay}
              </div>
              <div style="font-size: 11pt; font-style: italic; margin-bottom: 6pt;">${isApproved ? '(Ký điện tử xác nhận)' : '(Chưa ký duyệt)'}</div>
              <div style="height: 75pt; margin: 4pt 0;">
                ${
                  safeSigUrl
                    ? `<img src="${safeSigUrl}" width="160" height="70" style="object-fit: contain;" />`
                    : `<div style="font-style: italic; color: #888; padding-top: 20pt;">${isApproved ? '(Đã ký duyệt điện tử)' : '(Chưa phê duyệt)'}</div>`
                }
              </div>
              <div style="font-size: 13pt; font-weight: bold;">
                ${signerNameDisplay}
              </div>
            </td>
          </tr>
        </table>
      </div>
    </body>
    </html>
  `
}

/**
 * Xuất Biên bản Giao ban Tổ Nhà Sạch sang file Word (.doc)
 */
export function exportGiaoBanNhaSachToWord(session: GiaoBanNhaSach) {
  const html = buildNhaSachWordHtml(session)
  triggerDownload(
    html,
    `Bien-ban-giao-ban-Nha-Sach_Thang-${String(session.month).padStart(2, '0')}_${session.year}.doc`
  )
}
