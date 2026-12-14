import { useState, useRef, useEffect } from 'react'
import { useNavigate, Link } from '@tanstack/react-router'
import {
  Save,
  Check,
  FileDown,
  ArrowLeft,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { type GiaoBanKSNK, type ToGiamSatData, type ToKhuKhuanData, type ToDoVaiData, type ToXuLyChatThaiData, type SignatureData } from '../types'
import { useGiaoBanStore, AUTHORIZED_LEADERS } from '../stores/use-giao-ban-store'
import { useAuthRoleStore } from '../stores/use-auth-role-store'
import { mergeKSNKSession } from '../utils/merge-session'
import { SectionAdminInfo } from './sections/section-admin-info'
import { SectionToGiamSat } from './sections/section-to-giam-sat'
import { SectionToKhuKhuan } from './sections/section-to-khu-khuan'
import { SectionToDoVai } from './sections/section-to-do-vai'
import { SectionToChatThai } from './sections/section-to-chat-thai'
import { SectionNhanXet } from './sections/section-nhan-xet'
import { SignatureManager } from './signature-manager'
import { exportGiaoBanKSNKToWord } from '../utils/export-word'

interface GiaoBanKSNKFormProps {
  initialData?: GiaoBanKSNK
  isNew?: boolean
}

function getWeekAndYear(dateStr: string): { week: number; year: number } {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return { week: 1, year: new Date().getFullYear() }
  const target = new Date(d.valueOf())
  const dayNr = (d.getDay() + 6) % 7
  target.setDate(target.getDate() - dayNr + 3)
  const firstThursday = target.valueOf()
  target.setMonth(0, 1)
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7)
  }
  const week = 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000)
  return { week, year: d.getFullYear() }
}

export function GiaoBanKSNKForm({
  initialData,
  isNew = false,
}: GiaoBanKSNKFormProps) {
  const navigate = useNavigate()
  const { updateSession, createOrMergeKSNKSession, saveKSNKSessionWithDiff } = useGiaoBanStore()
  const { isLeaderUnlocked } = useAuthRoleStore()
  const [isSaving, setIsSaving] = useState(false)

  // 1. Admin Info State
  const [meetingDate, setMeetingDate] = useState(
    initialData?.meetingDate || new Date().toISOString().split('T')[0]
  )
  const initialDateCalc = getWeekAndYear(initialData?.meetingDate || new Date().toISOString().split('T')[0])
  const [weekNumber, setWeekNumber] = useState(initialData?.weekNumber || initialDateCalc.week)
  const [year, setYear] = useState(initialData?.year || initialDateCalc.year)
  const [sessionCode, setSessionCode] = useState(
    initialData?.sessionCode || `GB-KSNK-${initialDateCalc.year}-W${initialDateCalc.week}`
  )

  const handleMeetingDateChange = (newDate: string) => {
    setMeetingDate(newDate)
    const { week, year: y } = getWeekAndYear(newDate)
    setWeekNumber(week)
    setYear(y)
    setSessionCode(`GB-KSNK-${y}-W${week}`)
  }

  // Người chủ trì: để trống nếu tạo mới hoặc chưa chọn
  const [hostName, setHostName] = useState(initialData?.hostName || '')

  // Chữ ký: chỉ có khi đã ký trước đó
  const [signature, setSignature] = useState<SignatureData | undefined>(
    initialData?.signature || undefined
  )

  const handleHostChange = (newHost: string) => {
    setHostName(newHost)
    if (!newHost) {
      setSignature(undefined)
      return
    }
    const leader = AUTHORIZED_LEADERS.find((l) => l.name === newHost)
    if (leader) {
      const autoSig: SignatureData = {
        signedBy: leader.name,
        roleTitle: leader.roleTitle,
        signatureDataUrl: leader.signatureDataUrl,
        signatureType: 'preset',
        signedAt: new Date().toISOString(),
      }
      setSignature(autoSig)
    }
  }

  const [attendeesCount, setAttendeesCount] = useState(initialData?.attendeesCount ?? 0)
  const [absentCount, setAbsentCount] = useState(initialData?.absentCount || 0)
  const [absentNames, setAbsentNames] = useState(initialData?.absentNames || '')
  const [status, setStatus] = useState<GiaoBanKSNK['status']>(initialData?.status || 'draft')

  // 2. Tổ Giám sát State
  const [toGiamSat, setToGiamSat] = useState<ToGiamSatData>(
    initialData?.toGiamSat || {
      veSinhTayCacKhoa: { total: 0, reached: 0, rate: 0 },
      caNKBV: 0,
      tongDonVeSinhKhoa: 0,
      khuKhuanCacKhoa: 0,
      veSinhTayGMHSQuaCamera: { total: 0, reached: 0, rate: 0 },
      tamTruocPhauThuat: 0,
      veSinhPhongMo: { total: 0, reached: 0, rate: 0 },
    }
  )

  // 3. Tổ Khử khuẩn State
  const [toKhuKhuan, setToKhuKhuan] = useState<ToKhuKhuanData>(
    initialData?.toKhuKhuan || {
      noiSoi: 0,
      khongChiuNhiet: 0,
      chiuNhietDoVai: 0,
      chiuNhietDoSắt: 0,
      mucDoCao: 0,
    }
  )

  // 4. Tổ Đồ vải State
  const [toDoVai, setToDoVai] = useState<ToDoVaiData>(
    initialData?.toDoVai || {
      javenLit: 0,
      giayPhatRa: 0,
      tienGiatDichVu: 0,
    }
  )

  // 5. Tổ Xử lý chất thải State
  const [toChatThai, setToChatThai] = useState<ToXuLyChatThaiData>(
    initialData?.toChatThai || {
      chatThaiSinhHoat: { chuyen: 0, kg: 0 },
      chatThaiNguyHai: { chuyen: 0, kg: 0 },
      nhaVeSinhTac: { tongSo: 0, daXuLy: 0 },
    }
  )

  // 6. Nhận xét chung
  const [nhanXet, setNhanXet] = useState(
    initialData?.nhanXet ||
      [initialData?.issues, initialData?.proposals].filter(Boolean).join('\n') ||
      ''
  )

  // Handle Signature changes
  const handleSign = (newSig: SignatureData) => {
    setSignature(newSig)
    setStatus('approved')

    if (initialData?.id) {
      updateSession(initialData.id, {
        signature: newSig,
        status: 'approved',
      })
    }
  }

  const handleRemoveSign = () => {
    setSignature(undefined)
    setStatus('pending_approval')

    if (initialData?.id) {
      updateSession(initialData.id, {
        signature: undefined,
        status: 'pending_approval',
      })
    }
    toast.info('Đã gỡ chữ ký lãnh đạo. Biên bản chuyển về trạng thái Chờ duyệt.')
  }

  // Current session object (dùng để hiển thị, in, và so sánh diff)
  const currentSessionData: GiaoBanKSNK = {
    id: initialData?.id || 'preview-id',
    type: 'ksnk',
    sessionCode,
    weekNumber,
    year,
    meetingDate,
    hostName,
    secretaryName: initialData?.secretaryName,
    attendeesCount,
    absentCount,
    absentNames,
    status,
    toGiamSat,
    toKhuKhuan,
    toDoVai,
    toChatThai,
    nhanXet,
    issues: nhanXet,
    proposals: '',
    signature,
    createdAt: initialData?.createdAt || '',
    updatedAt: initialData?.updatedAt || '',
  }

  // Snapshot gốc lúc mở form hoặc sau mỗi lần đồng bộ thành công
  const baseSessionRef = useRef<GiaoBanKSNK>(
    initialData ? { ...initialData } : { ...currentSessionData }
  )

  const applySessionToForm = (s: GiaoBanKSNK) => {
    setMeetingDate(s.meetingDate)
    setWeekNumber(s.weekNumber)
    setYear(s.year)
    setSessionCode(s.sessionCode)
    setHostName(s.hostName)
    setAttendeesCount(s.attendeesCount)
    setAbsentCount(s.absentCount)
    setAbsentNames(s.absentNames || '')
    setStatus(s.status)
    setToGiamSat(s.toGiamSat)
    setToKhuKhuan(s.toKhuKhuan)
    setToDoVai(s.toDoVai)
    setToChatThai(s.toChatThai)
    setNhanXet(s.nhanXet || '')
    setSignature(s.signature)
  }

  // Khi Realtime từ Supabase cập nhật initialData, tự động gộp các ô người dùng chưa sửa
  useEffect(() => {
    if (isNew || !initialData) return
    if (initialData.updatedAt === baseSessionRef.current.updatedAt) return

    const mergedView = mergeKSNKSession(baseSessionRef.current, currentSessionData, initialData)
    applySessionToForm(mergedView)
    baseSessionRef.current = { ...initialData }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialData, isNew])

  // Handle Save
  const isApprovedAndLocked = status === 'approved' && !isLeaderUnlocked

  const handleSave = async (newStatus?: GiaoBanKSNK['status']) => {
    if (isSaving) return
    if (isApprovedAndLocked) {
      toast.error('Biên bản đã được ký duyệt. Chỉ Lãnh đạo mới có quyền sửa đổi!')
      return
    }

    if (!sessionCode.trim()) {
      toast.error('Vui lòng nhập mã phiên giao ban!')
      return
    }

    if (newStatus === 'approved' && !hostName.trim()) {
      toast.error('Vui lòng chọn Người chủ trì phiên họp trước khi hoàn tất & ký duyệt!')
      return
    }

    const finalStatus = newStatus || status
    const sessionId = initialData?.id || `gb-ksnk-${Date.now()}`

    // Đảm bảo có chữ ký khi duyệt
    let finalSignature = signature
    if (finalStatus === 'approved' && !finalSignature && hostName.trim()) {
      const leader = AUTHORIZED_LEADERS.find((l) => l.name === hostName) || AUTHORIZED_LEADERS[0]
      finalSignature = {
        signedBy: leader.name,
        roleTitle: leader.roleTitle,
        signatureDataUrl: leader.signatureDataUrl,
        signatureType: 'preset',
        signedAt: new Date().toISOString(),
      }
      setSignature(finalSignature)
    }

    const payload: GiaoBanKSNK = {
      id: sessionId,
      type: 'ksnk',
      sessionCode: sessionCode.trim(),
      weekNumber,
      year,
      meetingDate,
      hostName,
      secretaryName: initialData?.secretaryName,
      attendeesCount,
      absentCount,
      absentNames,
      status: finalStatus,
      toGiamSat,
      toKhuKhuan,
      toDoVai,
      toChatThai,
      nhanXet,
      issues: nhanXet,
      proposals: '',
      signature: finalSignature,
      createdAt: initialData?.createdAt || '',
      updatedAt: new Date().toISOString(),
    }

    setIsSaving(true)
    try {
      if (isNew) {
        const result = await createOrMergeKSNKSession(baseSessionRef.current, payload)
        baseSessionRef.current = { ...result.session }
        if (!result.synced) {
          toast.warning(
            'Đã lưu tạm trên máy nhưng chưa đồng bộ được lên máy chủ. Vui lòng kiểm tra mạng và bấm Lưu nháp lại!'
          )
        } else if (result.mergedIntoExisting) {
          toast.info(
            `Tuần ${result.session.weekNumber} đã được mở trước đó — đã tự động gộp số liệu của bạn vào phiên ${result.session.sessionCode}!`
          )
        } else {
          toast.success(`Đã tạo thành công phiên giao ban ${result.session.sessionCode}!`)
        }
        navigate({ to: '/giao-ban/$id', params: { id: result.session.id } })
      } else {
        const result = await saveKSNKSessionWithDiff(sessionId, baseSessionRef.current, payload)
        applySessionToForm(result.session)
        baseSessionRef.current = { ...result.session }
        if (!result.synced) {
          toast.warning(
            'Đã lưu tạm trên máy nhưng chưa đồng bộ được lên máy chủ. Vui lòng kiểm tra mạng và bấm Lưu nháp lại!'
          )
        } else {
          toast.success(
            finalStatus === 'approved'
              ? `Đã ký duyệt và hoàn tất biên bản ${result.session.sessionCode}!`
              : `Đã lưu nháp biên bản ${result.session.sessionCode}!`
          )
        }
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className='space-y-6 pb-12'>
      {/* Sticky Top Header */}
      <div className='sticky top-14 sm:top-16 z-20 -mx-4 px-3 py-2.5 sm:-mx-6 sm:px-6 sm:py-3 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 sm:gap-3'>
        <div className='flex items-center gap-2 sm:gap-3 min-w-0'>
          <Link
            to='/giao-ban'
            className='w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 transition-colors shadow-xs shrink-0'
          >
            <ArrowLeft className='w-4 h-4' />
          </Link>
          <div className='min-w-0'>
            <div className='flex items-center gap-1.5 sm:gap-2'>
              <h1 className='text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate'>
                Biên Bản Giao Ban
              </h1>
              {status === 'approved' ? (
                <span className='px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1 shrink-0'>
                  <CheckCircle2 className='w-3 h-3' /> Đã ký
                </span>
              ) : (
                <span className='px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400 border border-amber-200 dark:border-amber-800 flex items-center gap-1 shrink-0'>
                  <Clock className='w-3 h-3' /> Chờ duyệt
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Actions Bar */}
        <div className='flex items-center gap-1.5 sm:gap-2 shrink-0'>
          {/* Nút Xuất file Word: Chỉ Lãnh đạo mới thấy */}
          {isLeaderUnlocked && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => {
                exportGiaoBanKSNKToWord(currentSessionData)
                toast.success('Đã xuất biên bản giao ban ra file Word (.doc)!')
              }}
              className='h-8 text-xs font-semibold rounded-lg px-3 text-teal-800 border-teal-300 hover:bg-teal-50 dark:text-teal-300 dark:border-teal-700'
            >
              <FileDown className='w-3.5 h-3.5 mr-1.5 text-teal-700 dark:text-teal-400' />
              <span>Xuất file Word</span>
            </Button>
          )}

          {/* Nút Lưu nháp: Nhân viên & Lãnh đạo đều bấm được khi chưa chốt */}
          {!isApprovedAndLocked && (
            <Button
              type='button'
              variant='secondary'
              size='sm'
              disabled={isSaving}
              onClick={() => void handleSave('draft')}
              className='h-8 text-xs font-medium rounded-lg px-3'
            >
              <Save className='w-3.5 h-3.5 mr-1.5' />
              <span>{isSaving ? 'Đang lưu...' : 'Lưu nháp'}</span>
            </Button>
          )}

          {/* Nút Lưu & Hoàn tất: Chỉ Lãnh đạo mới có quyền ký duyệt */}
          {isLeaderUnlocked && (
            <Button
              type='button'
              size='sm'
              disabled={isSaving}
              onClick={() => void handleSave('approved')}
              className='h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-3.5 shadow-xs'
            >
              <Check className='w-3.5 h-3.5 mr-1.5' />
              <span>Lưu & Hoàn tất</span>
            </Button>
          )}
        </div>
      </div>

      {/* Cảnh báo chỉ đọc nếu biên bản đã ký duyệt và đang ở chế độ Nhân viên */}
      {isApprovedAndLocked && (
        <div className='rounded-xl border border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/50 dark:bg-emerald-950/30 p-3.5 text-xs text-emerald-900 dark:text-emerald-300 flex items-center gap-2 shadow-2xs'>
          <CheckCircle2 className='w-4 h-4 text-emerald-600 shrink-0' />
          <span>Biên bản này đã được Lãnh đạo ký duyệt hoàn tất. Ở chế độ Nhân viên, dữ liệu chỉ có thể xem, không thể thay đổi.</span>
        </div>
      )}

      {/* Main Continuous Document Sheet */}
      <div className='bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm p-6 sm:p-10 divide-y divide-slate-200/80 dark:divide-slate-800 space-y-8'>
        {/* I. Thông tin phiên họp */}
        <div className='pt-8 first:pt-0'>
          <SectionAdminInfo
            meetingDate={meetingDate}
            setMeetingDate={handleMeetingDateChange}
            hostName={hostName}
            setHostName={handleHostChange}
            attendeesCount={attendeesCount}
            setAttendeesCount={setAttendeesCount}
            absentCount={absentCount}
            setAbsentCount={setAbsentCount}
            absentNames={absentNames}
            setAbsentNames={setAbsentNames}
            isLeaderUnlocked={isLeaderUnlocked}
          />
        </div>

        {/* II. Tổ Giám sát */}
        <div className='pt-8 first:pt-0'>
          <SectionToGiamSat data={toGiamSat} onChange={setToGiamSat} />
        </div>

        {/* III. Tổ Khử khuẩn – Tiệt khuẩn */}
        <div className='pt-8 first:pt-0'>
          <SectionToKhuKhuan data={toKhuKhuan} onChange={setToKhuKhuan} />
        </div>

        {/* IV. Tổ Đồ vải & Giặt là */}
        <div className='pt-8 first:pt-0'>
          <SectionToDoVai data={toDoVai} onChange={setToDoVai} />
        </div>

        {/* V. Tổ Xử lý chất thải */}
        <div className='pt-8 first:pt-0'>
          <SectionToChatThai data={toChatThai} onChange={setToChatThai} />
        </div>

        {/* VI. Nhận xét */}
        <div className='pt-8 first:pt-0'>
          <div className='space-y-3'>
            <div className='pb-1 border-b border-slate-200 dark:border-slate-700'>
              <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
                <span className='w-2 h-2 rounded-full bg-slate-700 dark:bg-slate-300' />
                VI. Nhận xét & Ý kiến chỉ đạo
              </h2>
            </div>
            {isLeaderUnlocked ? (
              <SectionNhanXet value={nhanXet} onChange={setNhanXet} />
            ) : (
              <div className='p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 text-xs text-slate-600 dark:text-slate-400 leading-relaxed min-h-[70px] whitespace-pre-line'>
                {nhanXet || 'Chưa có ý kiến nhận xét của Người chủ trì phiên họp.'}
              </div>
            )}
          </div>
        </div>

        {/* VII. Phê duyệt & Ký tên */}
        <div className='pt-8 first:pt-0'>
          {isLeaderUnlocked ? (
            <SignatureManager
              signature={signature}
              onSign={handleSign}
              onRemoveSign={handleRemoveSign}
              hostName={hostName}
            />
          ) : (
            <div className='space-y-3'>
              <div className='pb-2 border-b border-slate-200 dark:border-slate-700'>
                <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
                  <span className='w-2 h-2 rounded-full bg-emerald-600' />
                  VII. Phê duyệt & Ký tên điện tử
                </h2>
              </div>
              <div className='p-4 rounded-xl border border-slate-200/80 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50 flex items-center justify-between'>
                <div className='text-xs text-slate-600 dark:text-slate-400'>
                  {status === 'approved' && signature ? (
                    <span className='font-semibold text-emerald-700 dark:text-emerald-400'>
                      ✓ Đã ký duyệt bởi {signature.signedBy} ({signature.roleTitle})
                    </span>
                  ) : (
                    <span className='italic'>
                      Chữ ký điện tử sẽ được tự động chèn khi Người chủ trì phê duyệt phiên họp.
                    </span>
                  )}
                </div>
                {status === 'approved' && signature?.signatureDataUrl && (
                  <img src={signature.signatureDataUrl} alt='Chữ ký' className='h-10 object-contain' />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
