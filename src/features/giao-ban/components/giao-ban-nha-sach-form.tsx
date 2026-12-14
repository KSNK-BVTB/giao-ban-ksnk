import { useState } from 'react'
import { useNavigate, Link } from '@tanstack/react-router'
import {
  Save,
  Check,
  Plus,
  Trash2,
  FileDown,
  ArrowLeft,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { GiaoBanNhaSach, RankBItem, SignatureData } from '../types'
import { useGiaoBanStore, AUTHORIZED_LEADERS } from '../stores/use-giao-ban-store'
import { useAuthRoleStore } from '../stores/use-auth-role-store'
import { SignatureManager } from './signature-manager'
import { exportGiaoBanNhaSachToWord } from '../utils/export-word'

interface GiaoBanNhaSachFormProps {
  initialData?: GiaoBanNhaSach
  isNew?: boolean
}

export function GiaoBanNhaSachForm({
  initialData,
  isNew = false,
}: GiaoBanNhaSachFormProps) {
  const navigate = useNavigate()
  const { addSession, updateSession } = useGiaoBanStore()

  const currentMonth = new Date().getMonth() + 1
  const currentYear = new Date().getFullYear()

  // State
  const { isLeaderUnlocked } = useAuthRoleStore()
  const [meetingDate, setMeetingDate] = useState(
    initialData?.meetingDate || new Date().toISOString().split('T')[0]
  )
  const [month, setMonth] = useState(initialData?.month || currentMonth)
  const [year, setYear] = useState(initialData?.year || currentYear)
  const [sessionCode, setSessionCode] = useState(
    initialData?.sessionCode || `GB-NS-${currentYear}-M${String(currentMonth).padStart(2, '0')}`
  )

  const handleDateChange = (newDate: string) => {
    setMeetingDate(newDate)
    const d = new Date(newDate)
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear()
      const m = d.getMonth() + 1
      setYear(y)
      setMonth(m)
      setSessionCode(`GB-NS-${y}-M${String(m).padStart(2, '0')}`)
    }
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
  const [status, setStatus] = useState<GiaoBanNhaSach['status']>(initialData?.status || 'draft')

  // Nhận xét chung & Vấn đề khác
  const [nhanXet, setNhanXet] = useState(
    initialData?.nhanXet ||
      [initialData?.issues, initialData?.proposals].filter(Boolean).join('\n') ||
      ''
  )
  const [otherIssues, setOtherIssues] = useState(initialData?.otherIssues || '')

  // Xếp loại cá nhân B
  const [rankingListB, setRankingListB] = useState<RankBItem[]>(
    initialData?.rankingListB || []
  )

  const [newPersonName, setNewPersonName] = useState('')
  const [newPersonScore, setNewPersonScore] = useState<string>('75')
  const [newPersonReason, setNewPersonReason] = useState('')

  const handleAddRankBPerson = () => {
    if (!newPersonName.trim()) {
      toast.error('Vui lòng nhập họ tên nhân viên!')
      return
    }
    if (!newPersonReason.trim()) {
      toast.error('Vui lòng nhập lý do xếp loại B!')
      return
    }

    const parsedScore = parseFloat(newPersonScore.replace(',', '.'))

    const newItem: RankBItem = {
      id: `rb-${Date.now()}`,
      fullName: newPersonName.trim(),
      score: Number.isFinite(parsedScore) ? parsedScore : 70,
      rank: 'B',
      reason: newPersonReason.trim(),
    }

    setRankingListB([...rankingListB, newItem])
    setNewPersonName('')
    setNewPersonScore('75')
    setNewPersonReason('')
    toast.success(`Đã thêm ${newItem.fullName} vào danh sách loại B`)
  }

  const handleRemoveRankBPerson = (id: string) => {
    setRankingListB(rankingListB.filter((p) => p.id !== id))
    toast.info('Đã xóa nhân viên khỏi danh sách loại B')
  }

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

  const currentSessionData: GiaoBanNhaSach = {
    id: initialData?.id || 'preview-ns-id',
    type: 'nha_sach',
    sessionCode,
    month,
    year,
    meetingDate,
    hostName,
    secretaryName: initialData?.secretaryName,
    attendeesCount,
    absentCount,
    absentNames,
    status,
    otherIssues,
    nhanXet,
    issues: nhanXet,
    proposals: '',
    rankingListB,
    signature,
    createdAt: initialData?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  const isApprovedAndLocked = status === 'approved' && !isLeaderUnlocked

  const handleSave = (newStatus?: GiaoBanNhaSach['status']) => {
    if (isApprovedAndLocked) {
      toast.error('Biên bản đã được ký duyệt. Chỉ Lãnh đạo mới có quyền sửa đổi!')
      return
    }

    if (newStatus === 'approved' && !hostName.trim()) {
      toast.error('Vui lòng chọn Người chủ trì phiên họp trước khi hoàn tất & ký duyệt!')
      return
    }

    const finalStatus = newStatus || status
    const sessionId = initialData?.id || `gb-ns-${Date.now()}`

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

    const payload: GiaoBanNhaSach = {
      id: sessionId,
      type: 'nha_sach',
      sessionCode: sessionCode.trim(),
      month,
      year,
      meetingDate,
      hostName,
      secretaryName: initialData?.secretaryName,
      attendeesCount,
      absentCount,
      absentNames,
      status: finalStatus,
      otherIssues,
      nhanXet,
      issues: nhanXet,
      proposals: '',
      rankingListB,
      signature: finalSignature,
      createdAt: initialData?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    if (isNew) {
      addSession(payload)
      toast.success('Đã tạo thành công biên bản giao ban Tổ Nhà Sạch!')
      navigate({ to: '/giao-ban/$id', params: { id: sessionId } })
    } else {
      updateSession(sessionId, payload)
      setStatus(finalStatus)
      toast.success(
        finalStatus === 'approved'
          ? 'Đã ký duyệt và hoàn tất biên bản giao ban Nhà Sạch!'
          : 'Đã lưu nháp biên bản giao ban!'
      )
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
                Giao Ban Tổ Nhà Sạch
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
          {/* Nút Xuất Word: Chỉ Lãnh đạo mới thấy */}
          {isLeaderUnlocked && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => {
                exportGiaoBanNhaSachToWord(currentSessionData)
                toast.success('Đã xuất biên bản giao ban nhà sạch ra file Word (.doc)!')
              }}
              className='h-8 text-xs font-semibold rounded-lg px-3 text-sky-800 border-sky-300 hover:bg-sky-50 dark:text-sky-300 dark:border-sky-700'
            >
              <FileDown className='w-3.5 h-3.5 mr-1.5 text-sky-700 dark:text-sky-400' />
              <span>Xuất file Word</span>
            </Button>
          )}

          {/* Nút Lưu nháp: Hiển thị cho cả nhân viên và lãnh đạo khi chưa khóa */}
          {!isApprovedAndLocked && (
            <Button
              type='button'
              variant='secondary'
              size='sm'
              onClick={() => handleSave('draft')}
              className='h-8 text-xs font-medium rounded-lg px-3'
            >
              <Save className='w-3.5 h-3.5 mr-1.5' />
              <span>Lưu nháp</span>
            </Button>
          )}

          {/* Nút Lưu & Hoàn tất: Chỉ Lãnh đạo mới có quyền ký duyệt */}
          {isLeaderUnlocked && (
            <Button
              type='button'
              size='sm'
              onClick={() => handleSave('approved')}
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
        {/* I. Thông tin hành chính */}
        <div className='pt-8 first:pt-0 space-y-4'>
          <div className='flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700'>
            <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
              <span className='w-2 h-2 rounded-full bg-sky-600' />
              I. Thông tin hành chính
            </h2>
            {!isLeaderUnlocked && (
              <span className='text-[11px] text-amber-700 dark:text-amber-400 font-medium italic'>
                (Người chủ trì & số người tham dự do Lãnh đạo điền khi họp)
              </span>
            )}
          </div>

          <div className={`grid gap-4 pt-1 ${isLeaderUnlocked ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
            {/* Ngày họp giao ban */}
            <div className='space-y-1.5'>
              <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
                Ngày họp giao ban
              </Label>
              <Input
                type='date'
                value={meetingDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className='h-10 text-xs font-medium border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
              />
            </div>

            {/* Tháng xếp loại */}
            <div className='space-y-1.5'>
              <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
                Tháng xếp loại
              </Label>
              <div className='flex items-center gap-1.5'>
                <button
                  type='button'
                  onClick={() => setMonth(Math.max(1, month - 1))}
                  className='h-10 w-9 flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-100 text-xs shadow-2xs'
                >
                  -
                </button>
                <div className='flex-1 h-10 flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-600 font-bold text-xs text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 shadow-2xs'>
                  Tháng {month}
                </div>
                <button
                  type='button'
                  onClick={() => setMonth(Math.min(12, month + 1))}
                  className='h-10 w-9 flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-100 text-xs shadow-2xs'
                >
                  +
                </button>
              </div>
            </div>

            {/* Người chủ trì: Chỉ Lãnh đạo mới được chọn */}
            {isLeaderUnlocked && (
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
                  Người chủ trì
                </Label>
                <Select
                  value={hostName || 'none'}
                  onValueChange={(val) => handleHostChange(val === 'none' ? '' : val)}
                >
                  <SelectTrigger className='h-10 text-xs font-semibold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'>
                    <SelectValue placeholder='-- Chọn người chủ trì khi bắt đầu họp --' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='none'>-- Chọn người chủ trì khi bắt đầu họp --</SelectItem>
                    {AUTHORIZED_LEADERS.map((leader) => (
                      <SelectItem key={leader.name} value={leader.name}>
                        {leader.name} — {leader.roleTitle}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {isLeaderUnlocked ? (
            <div className='grid gap-4 sm:grid-cols-2 pt-2'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
                  Số người tham dự
                </Label>
                <div className='grid grid-cols-2 gap-2'>
                  <div className='relative flex items-center'>
                    <span className='pointer-events-none absolute left-3 text-xs text-slate-500 font-medium'>Có:</span>
                    <Input
                      type='number'
                      inputMode='numeric'
                      min={0}
                      value={attendeesCount}
                      onChange={(e) => setAttendeesCount(parseInt(e.target.value) || 0)}
                      className='h-11 sm:h-10 pl-10 text-base sm:text-sm font-bold text-sky-700 dark:text-sky-400 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
                    />
                  </div>
                  <div className='relative flex items-center'>
                    <span className='pointer-events-none absolute left-3 text-xs text-slate-500 font-medium'>Vắng:</span>
                    <Input
                      type='number'
                      inputMode='numeric'
                      min={0}
                      value={absentCount}
                      onChange={(e) => setAbsentCount(parseInt(e.target.value) || 0)}
                      className='h-11 sm:h-10 pl-13 text-base sm:text-sm font-bold text-rose-600 dark:text-rose-400 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
                    />
                  </div>
                </div>
              </div>

              {absentCount > 0 && (
                <div className='space-y-1.5'>
                  <Label className='text-xs font-semibold text-rose-600'>
                    Lý do vắng mặt
                  </Label>
                  <Input
                    value={absentNames}
                    onChange={(e) => setAbsentNames(e.target.value)}
                    placeholder='Ví dụ: Trần Thị B (Nghỉ phép)...'
                    className='h-10 text-xs border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 shadow-2xs'
                  />
                </div>
              )}
            </div>
          ) : (
            <div className='min-h-10 px-3.5 py-2.5 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-4 gap-y-1'>
              {hostName || attendeesCount > 0 || absentCount > 0 ? (
                <>
                  <span>
                    <strong className='text-slate-700 dark:text-slate-300'>Người chủ trì:</strong>{' '}
                    {hostName || <span className='italic text-slate-400'>Chưa chọn</span>}
                  </span>
                  <span>
                    <strong className='text-slate-700 dark:text-slate-300'>Tham dự:</strong>{' '}
                    <span className='font-semibold text-sky-700 dark:text-sky-400'>{attendeesCount} có mặt</span>
                    {' / '}
                    <span className='font-semibold text-rose-600 dark:text-rose-400'>{absentCount} vắng</span>
                    {absentCount > 0 && absentNames ? ` (${absentNames})` : ''}
                  </span>
                </>
              ) : (
                <span className='italic text-slate-500'>
                  Người chủ trì và số người tham dự / vắng sẽ do Lãnh đạo tự điền khi buổi giao ban diễn ra.
                </span>
              )}
            </div>
          )}
        </div>

        {/* II. Danh sách xếp loại cá nhân B */}
        <div className='pt-8 first:pt-0 space-y-4'>
          <div className='pb-2 border-b border-slate-200 dark:border-slate-700'>
            <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
              <span className='w-2 h-2 rounded-full bg-amber-600' />
              II. Xếp loại cá nhân loại B
            </h2>
          </div>

          {/* Form thêm mới */}
          <div className='grid gap-2.5 sm:grid-cols-12 pt-1'>
            <div className='sm:col-span-4'>
              <Input
                placeholder='Họ và tên nhân viên...'
                value={newPersonName}
                onChange={(e) => setNewPersonName(e.target.value)}
                className='h-10 text-xs font-semibold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
              />
            </div>
            <div className='sm:col-span-2'>
              <Input
                type='text'
                inputMode='decimal'
                placeholder='Điểm (vd: 99,5)'
                value={newPersonScore}
                onChange={(e) => {
                  const val = e.target.value
                  if (/^[0-9]*[.,]?[0-9]*$/.test(val)) {
                    setNewPersonScore(val)
                  }
                }}
                className='h-11 sm:h-10 text-base sm:text-sm font-bold text-center border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
              />
            </div>
            <div className='sm:col-span-4'>
              <Input
                placeholder='Lý do vi phạm xếp loại B...'
                value={newPersonReason}
                onChange={(e) => setNewPersonReason(e.target.value)}
                className='h-10 text-xs border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
              />
            </div>
            <div className='sm:col-span-2'>
              <Button
                type='button'
                onClick={handleAddRankBPerson}
                className='w-full h-10 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg gap-1 shadow-2xs'
              >
                <Plus className='w-3.5 h-3.5' /> Thêm
              </Button>
            </div>
          </div>

          {/* Danh sách table */}
          {rankingListB.length > 0 ? (
            <div className='overflow-x-auto pt-2'>
              <table className='w-full text-xs text-left'>
                <thead>
                  <tr className='text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-700'>
                    <th className='py-2.5 font-semibold text-slate-700 dark:text-slate-300'>Họ Tên</th>
                    <th className='py-2.5 text-center w-24'>Điểm</th>
                    <th className='py-2.5 text-center w-24'>Xếp Loại</th>
                    <th className='py-2.5'>Lý Do Vi Phạm</th>
                    <th className='py-2.5 text-right w-16'>Xóa</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-slate-100 dark:divide-slate-800'>
                  {rankingListB.map((item) => (
                    <tr key={item.id} className='hover:bg-slate-50/50 dark:hover:bg-slate-800/30'>
                      <td className='py-2.5 font-semibold text-slate-900 dark:text-slate-100'>{item.fullName}</td>
                      <td className='py-2.5 text-center font-bold text-amber-600'>{item.score}</td>
                      <td className='py-2.5 text-center'>
                        <span className='px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400 border border-amber-200 dark:border-amber-800'>
                          Loại B
                        </span>
                      </td>
                      <td className='py-2.5 text-slate-600 dark:text-slate-300'>{item.reason}</td>
                      <td className='py-2.5 text-right'>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          onClick={() => handleRemoveRankBPerson(item.id)}
                          className='h-7 w-7 text-rose-500 hover:text-rose-700'
                        >
                          <Trash2 className='w-3.5 h-3.5' />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className='p-4 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg'>
              Tháng này toàn tổ đạt loại A (không có cá nhân xếp loại B).
            </div>
          )}
          {/* Các vấn đề khác trong tháng của Tổ Nhà Sạch */}
          <div className='pt-3 border-t border-slate-100 dark:border-slate-800'>
            <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
              Các vấn đề khác trong tháng
            </Label>
            <Input
              value={otherIssues}
              onChange={(e) => setOtherIssues(e.target.value)}
              placeholder='Ghi chép các sự cố phát sinh về nhân sự, dụng cụ lau dọn, phản ánh khoa phòng...'
              className='mt-1.5 h-10 text-xs border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
            />
          </div>
        </div>

        {/* III. Nhận xét */}
        <div className='pt-8 first:pt-0 space-y-4'>
          <div className='pb-2 border-b border-slate-200 dark:border-slate-700'>
            <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
              <span className='w-2 h-2 rounded-full bg-purple-600' />
              III. Nhận xét & Ý kiến chỉ đạo
            </h2>
          </div>

          <div className='pt-1 space-y-1.5'>
            {isLeaderUnlocked ? (
              <Textarea
                value={nhanXet}
                onChange={(e) => setNhanXet(e.target.value)}
                placeholder='Nhập nhận xét, đánh giá chung và kết luận chỉ đạo công tác vệ sinh tháng...'
                rows={4}
                className='text-xs leading-relaxed resize-y border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
              />
            ) : (
              <div className='p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 text-xs text-slate-600 dark:text-slate-400 leading-relaxed min-h-[70px] whitespace-pre-line'>
                {nhanXet || 'Chưa có ý kiến nhận xét của Người chủ trì phiên họp.'}
              </div>
            )}
          </div>
        </div>

        {/* IV. Chữ ký Lãnh đạo Khoa */}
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
                  IV. Phê duyệt & Ký tên điện tử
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
