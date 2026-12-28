import { Printer, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { type GiaoBanNhaSach } from '../types'
import { formatDatePartsVN } from '../utils/date-utils'
import { HOSPITAL_NAME, HOSPITAL_PARENT_ORG } from '../utils/export-word'

interface NhaSachPrintViewProps {
  session: GiaoBanNhaSach
  onClose: () => void
}

export function NhaSachPrintView({ session, onClose }: NhaSachPrintViewProps) {
  const { day, month, year } = formatDatePartsVN(session.meetingDate)
  const isApproved = session.status === 'approved'

  const handlePrint = () => {
    window.print()
  }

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
            className='h-8 text-xs font-semibold bg-sky-700 hover:bg-sky-800 text-white gap-1.5 shadow-sm'
          >
            <Printer className='h-3.5 w-3.5' /> In biên bản (Ctrl + P / Lưu PDF)
          </Button>
        </div>
      </div>

      {/* Tờ giấy in A4 chuẩn y tế */}
      <div
        id='printable-area-nha-sach'
        className='w-full max-w-[210mm] min-h-[297mm] bg-white text-black p-8 sm:p-12 shadow-xl sm:rounded-sm space-y-6 text-[13px] leading-relaxed font-serif'
        style={{ color: '#000' }}
      >
        {/* Quốc hiệu, Tiêu ngữ & Đơn vị */}
        <div className='grid grid-cols-2 gap-4 text-center items-start border-b border-black/20 pb-4'>
          <div>
            <div className='text-[11px] font-semibold uppercase tracking-tight'>{HOSPITAL_PARENT_ORG}</div>
            <div className='text-[11px] font-bold uppercase'>{HOSPITAL_NAME}</div>
            <div className='text-[11px] font-bold uppercase underline underline-offset-2'>
              KHOA KSNK • TỔ NHÀ SẠCH
            </div>
            <div className='text-[11px] mt-1 font-mono text-slate-700'>
              Số: {session.month}/BB-GB-TNS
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
            BIÊN BẢN GIAO BAN ĐỊNH KỲ THÁNG TỔ NHÀ SẠCH
          </h2>
          <div className='text-xs font-semibold italic text-slate-700'>
            (Tháng {session.month} / Năm {session.year} • Mã phiên: {session.sessionCode})
          </div>
          {!isApproved && (
            <div className='text-[11px] font-bold text-amber-700 uppercase'>
              (Bản nháp — chưa phê duyệt)
            </div>
          )}
        </div>

        {/* I. Thời gian & Thành phần */}
        <div className='space-y-1 text-[13px]'>
          <div className='font-bold uppercase text-[12px]'>I. THỜI GIAN & THÀNH PHẦN THAM DỰ:</div>
          <div className='grid grid-cols-2 gap-2 pl-4'>
            <div>• <strong>Thời gian:</strong> 14 giờ 00 ngày {session.meetingDate}</div>
            <div>• <strong>Địa điểm:</strong> Phòng họp Khoa Kiểm soát nhiễm khuẩn</div>
            <div className='col-span-2'>
              • <strong>Chủ trì cuộc họp:</strong> {session.hostName?.trim() || '(Chưa chọn người chủ trì)'}
            </div>
            <div className='col-span-2'>
              • <strong>Sĩ số tham gia:</strong> Tổng số: {session.attendeesCount + session.absentCount} người (Có mặt:{' '}
              {session.attendeesCount}, Vắng: {session.absentCount}{' '}
              {session.absentNames ? `[Lý do: ${session.absentNames}]` : ''})
            </div>
          </div>
        </div>

        {/* II. Xếp loại cá nhân trong tháng (Trọng tâm) */}
        <div className='space-y-3 text-[12px]'>
          <div className='font-bold uppercase text-[12px]'>II. ĐÁNH GIÁ & XẾP LOẠI CÁ NHÂN TRONG THÁNG:</div>
          <p className='pl-4 text-[12px] italic text-slate-700'>
            (Căn cứ vào mức độ chấp hành nội quy, số lỗi vi phạm trong các ca trực vệ sinh và điểm đánh giá thi đua)
          </p>

          <table className='w-full border-collapse border border-black text-left'>
            <thead>
              <tr className='bg-slate-100 font-bold text-center border-b border-black'>
                <th className='border border-black p-1.5 w-10'>STT</th>
                <th className='border border-black p-1.5 w-44'>Họ và tên nhân viên</th>
                <th className='border border-black p-1.5 w-20 text-center'>Điểm số</th>
                <th className='border border-black p-1.5 w-24 text-center'>Xếp loại</th>
                <th className='border border-black p-1.5'>Lý do / Lỗi vi phạm nhiều nhất trong tháng</th>
              </tr>
            </thead>
            <tbody>
              {session.rankingListB && session.rankingListB.length > 0 ? (
                session.rankingListB.map((item, idx) => (
                  <tr key={item.id}>
                    <td className='border border-black p-1.5 text-center'>{idx + 1}</td>
                    <td className='border border-black p-1.5 font-bold'>{item.fullName}</td>
                    <td className='border border-black p-1.5 text-center font-semibold'>{item.score} đ</td>
                    <td className='border border-black p-1.5 text-center font-bold text-rose-800'>
                      Loại {item.rank}
                    </td>
                    <td className='border border-black p-1.5'>{item.reason}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className='border border-black p-3 text-center italic text-slate-600'>
                    100% nhân viên hoàn thành tốt nhiệm vụ, không có cá nhân bị xếp loại B trong tháng này.
                  </td>
                </tr>
              )}
              {session.otherIssues && (
                <tr className='italic text-slate-700 bg-slate-50/40'>
                  <td className='border border-black p-1 text-center'>*</td>
                  <td className='border border-black p-1' colSpan={4}>
                    <span className='font-semibold not-italic'>Vấn đề khác trong tháng:</span> {session.otherIssues}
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
            {session.nhanXet || session.issues || 'Duy trì tốt chất lượng vệ sinh bề mặt và thu gom rác thải.'}
          </div>
        </div>

        {/* IV. Phần chữ ký xác nhận */}
        <div className='flex justify-end pt-6 mt-8 break-inside-avoid'>
          <div className='text-center min-w-[240px]'>
            <div className='font-bold uppercase text-[13px]'>
              {isApproved
                ? session.signature?.roleTitle || 'LÃNH ĐẠO KHOA / TỔ TRƯỞNG NHÀ SẠCH'
                : 'NGƯỜI CHỦ TRÌ PHIÊN HỌP'}
            </div>
            <div className='text-[11px] italic'>
              {isApproved ? '(Ký điện tử xác nhận)' : '(Chưa ký duyệt)'}
            </div>
            <div className='h-20 flex items-center justify-center my-1'>
              {isApproved && session.signature?.signatureDataUrl ? (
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
              {isApproved && session.signature?.signedBy
                ? session.signature.signedBy
                : session.hostName?.trim() || '(Chưa ký duyệt)'}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
