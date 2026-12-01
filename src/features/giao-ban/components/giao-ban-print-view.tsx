import { Printer, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GiaoBanKSNK } from '../types'

interface GiaoBanPrintViewProps {
  session: GiaoBanKSNK
  onClose: () => void
}

function formatVND(amount: number): string {
  if (!amount || isNaN(amount)) return '0 đ'
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)
}

function formatDateVN(dateStr: string): { day: string; month: string; year: string } {
  try {
    const d = new Date(dateStr)
    return {
      day: String(d.getDate()).padStart(2, '0'),
      month: String(d.getMonth() + 1).padStart(2, '0'),
      year: String(d.getFullYear()),
    }
  } catch {
    return { day: '...', month: '...', year: '2026' }
  }
}

export function GiaoBanPrintView({ session, onClose }: GiaoBanPrintViewProps) {
  const { day, month, year } = formatDateVN(session.meetingDate)

  const handlePrint = () => {
    window.print()
  }

  const vstRate = session.toGiamSat.veSinhTayCacKhoa.rate
  const cameraRate = session.toGiamSat.veSinhTayGMHSQuaCamera.rate
  const pmRate = session.toGiamSat.veSinhPhongMo.rate

  return (
    <div className='fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex flex-col items-center p-0 sm:p-4'>
      {/* Top Action Bar (Không in ra) */}
      <div className='no-print sticky top-0 z-10 w-full max-w-4xl bg-white dark:bg-slate-900 border-b sm:border sm:rounded-xl border-slate-200 dark:border-slate-800 p-3 shadow-md flex items-center justify-between my-0 sm:my-3'>
        <div className='flex items-center gap-2'>
          <Button variant='outline' size='sm' onClick={onClose} className='h-8 text-xs gap-1.5'>
            <ArrowLeft className='h-3.5 w-3.5' /> Quay lại chỉnh sửa
          </Button>
          <span className='text-xs text-slate-500 hidden sm:inline'>
            Xem trước bản in A4 • {session.sessionCode}
          </span>
        </div>
        <div className='flex items-center gap-2'>
          <Button
            size='sm'
            onClick={handlePrint}
            className='h-8 text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white gap-1.5 shadow-sm'
          >
            <Printer className='h-3.5 w-3.5' /> In biên bản (Ctrl + P / Lưu PDF)
          </Button>
        </div>
      </div>

      {/* Tờ giấy in A4 chuẩn y tế */}
      <div
        id='printable-area'
        className='w-full max-w-[210mm] min-h-[297mm] bg-white text-black p-8 sm:p-12 shadow-xl sm:rounded-sm space-y-6 text-[13px] leading-relaxed font-serif'
        style={{ color: '#000' }}
      >
        {/* Quốc hiệu, Tiêu ngữ & Đơn vị */}
        <div className='grid grid-cols-2 gap-4 text-center items-start border-b border-black/20 pb-4'>
          <div>
            <div className='text-[12px] font-semibold uppercase tracking-tight'>SỞ Y TẾ TỈNH / THÀNH PHỐ</div>
            <div className='text-[13px] font-bold uppercase'>BỆNH VIỆN ĐA KHOA</div>
            <div className='text-[12px] font-bold uppercase underline underline-offset-2'>
              KHOA KIỂM SOÁT NHIỄM KHUẨN
            </div>
            <div className='text-[11px] mt-1 font-mono text-slate-700'>
              Số: {session.weekNumber}/BB-GB-KSNK
            </div>
          </div>
          <div>
            <div className='text-[12px] font-bold uppercase'>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
            <div className='text-[12px] font-semibold underline underline-offset-4'>
              Độc lập - Tự do - Hạnh phúc
            </div>
            <div className='text-[12px] italic mt-2'>
              Ngày {day} tháng {month} năm {year}
            </div>
          </div>
        </div>

        {/* Tiêu đề biên bản */}
        <div className='text-center space-y-1 my-4'>
          <h2 className='text-base sm:text-lg font-bold uppercase tracking-wide'>
            BIÊN BẢN GIAO BAN TUẦN KHOA KIỂM SOÁT NHIỄM KHUẨN
          </h2>
          <div className='text-xs font-semibold italic text-slate-700'>
            (Tuần thứ {session.weekNumber} / Năm {session.year} • Mã phiên: {session.sessionCode})
          </div>
        </div>

        {/* I. Thời gian & Thành phần */}
        <div className='space-y-1 text-[13px]'>
          <div className='font-bold uppercase text-[12px]'>I. THỜI GIAN & THÀNH PHẦN THAM DỰ:</div>
          <div className='grid grid-cols-2 gap-2 pl-4'>
            <div>• <strong>Thời gian:</strong> 11 giờ 30 ngày {session.meetingDate}</div>
            <div>• <strong>Địa điểm:</strong> Phòng họp Khoa KSNK</div>
            <div className='col-span-2'>• <strong>Chủ trì cuộc họp:</strong> {session.hostName}</div>
            <div className='col-span-2'>
              • <strong>Sĩ số tham gia:</strong> Tổng số: {session.attendeesCount + session.absentCount} người (Có mặt:{' '}
              {session.attendeesCount}, Vắng: {session.absentCount}{' '}
              {session.absentNames ? `[Lý do: ${session.absentNames}]` : ''})
            </div>
          </div>
        </div>

        {/* II. Báo cáo số liệu các tổ */}
        <div className='space-y-3 text-[12px]'>
          <div className='font-bold uppercase text-[12px]'>II. NỘI DUNG BÁO CÁO SỐ LIỆU CÁC TỔ CHUYÊN MÔN:</div>

          {/* Bảng tổng hợp số liệu 4 tổ */}
          <table className='w-full border-collapse border border-black text-left'>
            <thead>
              <tr className='bg-slate-100 font-bold text-center border-b border-black'>
                <th className='border border-black p-1.5 w-10'>STT</th>
                <th className='border border-black p-1.5'>Tổ chuyên môn / Chỉ tiêu giám sát</th>
                <th className='border border-black p-1.5 w-24 text-center'>Đơn vị tính</th>
                <th className='border border-black p-1.5 w-24 text-center'>Số lượng</th>
                <th className='border border-black p-1.5 w-28 text-center'>Tỷ lệ / Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {/* 1. Tổ Giám sát */}
              <tr className='font-bold bg-slate-50'>
                <td className='border border-black p-1 text-center'>1</td>
                <td className='border border-black p-1' colSpan={4}>TỔ GIÁM SÁT CHUYÊN MÔN</td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Giám sát vệ sinh tay các khoa (Đạt / Tổng lượt)</td>
                <td className='border border-black p-1 text-center'>Lượt</td>
                <td className='border border-black p-1 text-center font-semibold'>
                  {session.toGiamSat.veSinhTayCacKhoa.reached} / {session.toGiamSat.veSinhTayCacKhoa.total}
                </td>
                <td className='border border-black p-1 text-center font-bold'>
                  {vstRate.toFixed(1)}%
                </td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Giám sát vệ sinh tay khoa GMHS qua Camera</td>
                <td className='border border-black p-1 text-center'>Lượt</td>
                <td className='border border-black p-1 text-center font-semibold'>
                  {session.toGiamSat.veSinhTayGMHSQuaCamera.reached} / {session.toGiamSat.veSinhTayGMHSQuaCamera.total}
                </td>
                <td className='border border-black p-1 text-center font-bold'>
                  {cameraRate.toFixed(1)}%
                </td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Vệ sinh phòng mổ (Đạt / Tổng lượt)</td>
                <td className='border border-black p-1 text-center'>Lượt</td>
                <td className='border border-black p-1 text-center font-semibold'>
                  {session.toGiamSat.veSinhPhongMo.reached} / {session.toGiamSat.veSinhPhongMo.total}
                </td>
                <td className='border border-black p-1 text-center font-bold'>
                  {pmRate.toFixed(1)}%
                </td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Số ca Nhiễm khuẩn bệnh viện (NKBV) phát hiện</td>
                <td className='border border-black p-1 text-center'>Ca</td>
                <td className='border border-black p-1 text-center font-bold text-rose-700'>
                  {session.toGiamSat.caNKBV}
                </td>
                <td className='border border-black p-1 text-center'>
                  {session.toGiamSat.caNKBV === 0 ? 'Trong giới hạn' : 'Đang giám sát'}
                </td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Tổng dọn vệ sinh khoa / Khử khuẩn môi trường</td>
                <td className='border border-black p-1 text-center'>Lần</td>
                <td className='border border-black p-1 text-center font-semibold'>
                  {session.toGiamSat.tongDonVeSinhKhoa} / {session.toGiamSat.khuKhuanCacKhoa}
                </td>
                <td className='border border-black p-1 text-center'>Dọn dẹp / Khử khuẩn</td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Số lượt bệnh nhân tắm trước phẫu thuật</td>
                <td className='border border-black p-1 text-center'>Lượt</td>
                <td className='border border-black p-1 text-center font-semibold'>
                  {session.toGiamSat.tamTruocPhauThuat}
                </td>
                <td className='border border-black p-1 text-center'>Đạt chuẩn bị mổ</td>
              </tr>
              {session.toGiamSat.otherIssues && (
                <tr className='italic text-slate-700 bg-slate-50/40'>
                  <td className='border border-black p-1 text-center'>*</td>
                  <td className='border border-black p-1' colSpan={4}>
                    <span className='font-semibold not-italic'>Vấn đề khác:</span> {session.toGiamSat.otherIssues}
                  </td>
                </tr>
              )}

              {/* 2. Tổ Khử khuẩn – Tiệt khuẩn */}
              <tr className='font-bold bg-slate-50'>
                <td className='border border-black p-1 text-center'>2</td>
                <td className='border border-black p-1' colSpan={4}>TỔ KHỬ KHUẨN – TIỆT KHUẨN</td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Số bộ nội soi đã tiệt khuẩn</td>
                <td className='border border-black p-1 text-center'>Bộ</td>
                <td className='border border-black p-1 text-center font-semibold'>{session.toKhuKhuan.noiSoi}</td>
                <td className='border border-black p-1 text-center'>Nội soi mềm/cứng</td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Số bộ dụng cụ không chịu nhiệt</td>
                <td className='border border-black p-1 text-center'>Bộ</td>
                <td className='border border-black p-1 text-center font-semibold'>{session.toKhuKhuan.khongChiuNhiet}</td>
                <td className='border border-black p-1 text-center'>Plasma/Hóa chất</td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Số bộ dụng cụ chịu nhiệt (Đồ vải / Đồ sắt)</td>
                <td className='border border-black p-1 text-center'>Bộ / Gói</td>
                <td className='border border-black p-1 text-center font-semibold'>
                  {session.toKhuKhuan.chiuNhietDoVai} / {session.toKhuKhuan.chiuNhietDoSắt}
                </td>
                <td className='border border-black p-1 text-center'>Hấp sấy nhiệt cao</td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Số bộ dụng cụ xử lý mức độ cao</td>
                <td className='border border-black p-1 text-center'>Bộ</td>
                <td className='border border-black p-1 text-center font-semibold'>{session.toKhuKhuan.mucDoCao}</td>
                <td className='border border-black p-1 text-center'>Đúng quy trình</td>
              </tr>
              {session.toKhuKhuan.otherIssues && (
                <tr className='italic text-slate-700 bg-slate-50/40'>
                  <td className='border border-black p-1 text-center'>*</td>
                  <td className='border border-black p-1' colSpan={4}>
                    <span className='font-semibold not-italic'>Vấn đề khác:</span> {session.toKhuKhuan.otherIssues}
                  </td>
                </tr>
              )}

              {/* 3. Tổ Đồ vải */}
              <tr className='font-bold bg-slate-50'>
                <td className='border border-black p-1 text-center'>3</td>
                <td className='border border-black p-1' colSpan={4}>TỔ ĐỒ VẢI</td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Số lượng hóa chất Javen đã sử dụng</td>
                <td className='border border-black p-1 text-center'>Lít</td>
                <td className='border border-black p-1 text-center font-semibold'>{session.toDoVai.javenLit}</td>
                <td className='border border-black p-1 text-center'>Tiêu hao tuần</td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Số lượng giấy vệ sinh phát ra các khoa</td>
                <td className='border border-black p-1 text-center'>Cuộn/Gói</td>
                <td className='border border-black p-1 text-center font-semibold'>{session.toDoVai.giayPhatRa}</td>
                <td className='border border-black p-1 text-center'>Cấp phát định kỳ</td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Số tiền giặt đồ dịch vụ thu được</td>
                <td className='border border-black p-1 text-center'>VNĐ</td>
                <td className='border border-black p-1 text-center font-bold' colSpan={2}>
                  {formatVND(session.toDoVai.tienGiatDichVu)}
                </td>
              </tr>
              {session.toDoVai.otherIssues && (
                <tr className='italic text-slate-700 bg-slate-50/40'>
                  <td className='border border-black p-1 text-center'>*</td>
                  <td className='border border-black p-1' colSpan={4}>
                    <span className='font-semibold not-italic'>Vấn đề khác:</span> {session.toDoVai.otherIssues}
                  </td>
                </tr>
              )}

              {/* 4. Tổ Xử lý chất thải */}
              <tr className='font-bold bg-slate-50'>
                <td className='border border-black p-1 text-center'>4</td>
                <td className='border border-black p-1' colSpan={4}>TỔ XỬ LÝ CHẤT THẢI & VỆ SINH MÔI TRƯỜNG</td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Chất thải sinh hoạt bàn giao công ty môi trường</td>
                <td className='border border-black p-1 text-center'>Chuyến / Kg</td>
                <td className='border border-black p-1 text-center font-semibold'>
                  {session.toChatThai.chatThaiSinhHoat.chuyen} chuyến
                </td>
                <td className='border border-black p-1 text-center font-bold'>
                  {session.toChatThai.chatThaiSinhHoat.kg.toLocaleString('vi-VN')} kg
                </td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Chất thải y tế nguy hại (lây nhiễm) bàn giao</td>
                <td className='border border-black p-1 text-center'>Chuyến / Kg</td>
                <td className='border border-black p-1 text-center font-semibold'>
                  {session.toChatThai.chatThaiNguyHai.chuyen} chuyến
                </td>
                <td className='border border-black p-1 text-center font-bold'>
                  {session.toChatThai.chatThaiNguyHai.kg.toLocaleString('vi-VN')} kg
                </td>
              </tr>
              <tr>
                <td className='border border-black p-1 text-center'>-</td>
                <td className='border border-black p-1'>Sự cố nhà vệ sinh bị tắc (Đã xử lý / Tổng số)</td>
                <td className='border border-black p-1 text-center'>Vụ</td>
                <td className='border border-black p-1 text-center font-semibold'>
                  {session.toChatThai.nhaVeSinhTac.daXuLy} / {session.toChatThai.nhaVeSinhTac.tongSo}
                </td>
                <td className='border border-black p-1 text-center'>
                  {session.toChatThai.nhaVeSinhTac.tongSo === session.toChatThai.nhaVeSinhTac.daXuLy
                    ? 'Đã xử lý 100%'
                    : 'Còn tồn đọng'}
                </td>
              </tr>
              {session.toChatThai.otherIssues && (
                <tr className='italic text-slate-700 bg-slate-50/40'>
                  <td className='border border-black p-1 text-center'>*</td>
                  <td className='border border-black p-1' colSpan={4}>
                    <span className='font-semibold not-italic'>Vấn đề khác:</span> {session.toChatThai.otherIssues}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* III. Nhận xét & Chỉ đạo của chủ trì */}
        <div className='space-y-1 text-[13px]'>
          <div className='font-bold uppercase text-[12px]'>III. Ý KIẾN NHẬN XÉT & CHỈ ĐẠO CỦA CHỦ TRÌ:</div>
          <div className='pl-4 whitespace-pre-line leading-relaxed'>
            {session.nhanXet || session.issues || 'Các tổ thực hiện nghiêm túc nhiệm vụ theo đúng kế hoạch.'}
          </div>
        </div>

        {/* IV. Phần chữ ký xác nhận */}
        <div className='flex justify-end pt-6 mt-8 break-inside-avoid'>
          <div className='text-center min-w-[240px]'>
            <div className='font-bold uppercase text-[13px]'>
              {session.signature?.roleTitle || 'TRƯỞNG KHOA KIỂM SOÁT NHIỄM KHUẨN'}
            </div>
            <div className='text-[11px] italic'>(Ký điện tử xác nhận)</div>
            <div className='h-20 flex items-center justify-center my-1'>
              {session.signature?.signatureDataUrl ? (
                <img
                  src={session.signature.signatureDataUrl}
                  alt='Chữ ký lãnh đạo'
                  className='max-h-18 max-w-full object-contain'
                />
              ) : (
                <span className='text-xs italic text-slate-400'>(Chưa ký duyệt)</span>
              )}
            </div>
            <div className='font-bold text-[13px]'>
              {session.signature?.signedBy || session.hostName || 'ThS.BS. Phan Thị Mùi'}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
