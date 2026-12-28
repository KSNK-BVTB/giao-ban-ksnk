import { useState, useRef, useEffect } from 'react'
import { useNavigate, Link } from '@tanstack/react-router'
import {
  Save,
  Check,
  FileDown,
  ArrowLeft,
  CheckCircle2,
  Clock,
  RotateCcw,
  AlertTriangle,
  History,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import {
  type GiaoBanKSNK,
  type ToGiamSatData,
  type ToKhuKhuanData,
  type ToDoVaiData,
  type ToXuLyChatThaiData,
  type SignatureData,
} from '../types'
import { useGiaoBanStore, AUTHORIZED_LEADERS } from '../stores/use-giao-ban-store'
import { useAuthRoleStore } from '../stores/use-auth-role-store'
import {
  buildDraftKey,
  prepareSessionForDraft,
  restoreSessionFromDraft,
  useFormDraftGuard,
  useUnsavedNavigationBlocker,
} from '../hooks/use-form-draft-guard'
import {
  DraftRestoreBanner,
  DraftStatusBadge,
  UnsavedChangesDialog,
} from './draft-guard-ui'
import { ConflictDialog } from './conflict-dialog'
import { AuditLogDialog } from './audit-log-dialog'
import {
  type FieldConflict,
  mergeKSNKSessionWithConflicts,
} from '../utils/merge-session'
import { SectionAdminInfo } from './sections/section-admin-info'
import { SectionToGiamSat } from './sections/section-to-giam-sat'
import { SectionToKhuKhuan } from './sections/section-to-khu-khuan'
import { SectionToDoVai } from './sections/section-to-do-vai'
import { SectionToChatThai } from './sections/section-to-chat-thai'
import { SectionNhanXet } from './sections/section-nhan-xet'
import { SignatureManager } from './signature-manager'
import { exportGiaoBanKSNKToWord } from '../utils/export-word'
import {
  formatKSNKSessionCode,
  getISOWeekAndYear,
  getTodayVN,
} from '../utils/date-utils'
import { validateKSNKSession } from '../utils/validation'

interface GiaoBanKSNKFormProps {
  initialData?: GiaoBanKSNK
  isNew?: boolean
  deletedOnServer?: boolean
}

interface ConflictState {
  conflicts: FieldConflict[]
  remote: GiaoBanKSNK
  targetId: string
  pendingStatus: GiaoBanKSNK['status'] | null
  allowDowngradeApproved?: boolean
}

export function GiaoBanKSNKForm({
  initialData,
  isNew = false,
  deletedOnServer = false,
}: GiaoBanKSNKFormProps) {
  const navigate = useNavigate()
  const { createOrMergeKSNKSession, saveKSNKSessionWithDiff } = useGiaoBanStore()
  const { isLeaderUnlocked, lockLeader } = useAuthRoleStore()
  const [isSaving, setIsSaving] = useState(false)
  const [reopenConfirmOpen, setReopenConfirmOpen] = useState(false)
  const [auditOpen, setAuditOpen] = useState(false)
  const [conflictState, setConflictState] = useState<ConflictState | null>(null)
  const bypassBlockerRef = useRef(false)

  // 1. Admin Info State (dùng múi giờ Việt Nam và năm theo tuần ISO-8601)
  const [meetingDate, setMeetingDate] = useState(
    () => initialData?.meetingDate || getTodayVN()
  )
  const [initialDateCalc] = useState(() =>
    getISOWeekAndYear(initialData?.meetingDate || getTodayVN())
  )
  const [weekNumber, setWeekNumber] = useState(initialData?.weekNumber || initialDateCalc.week)
  const [year, setYear] = useState(initialData?.year || initialDateCalc.year)
  const [sessionCode, setSessionCode] = useState(
    initialData?.sessionCode || formatKSNKSessionCode(initialDateCalc.year, initialDateCalc.week)
  )

  const handleMeetingDateChange = (newDate: string) => {
    setMeetingDate(newDate)
    const { week, year: y } = getISOWeekAndYear(newDate)
    setWeekNumber(week)
    setYear(y)
    setSessionCode(formatKSNKSessionCode(y, week))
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

  // Chỉ cập nhật state cục bộ của form khi đổi file chữ ký (chỉ lưu máy chủ khi bấm Lưu)
  const handleSign = (newSig: SignatureData) => {
    setSignature(newSig)
  }

  const handleRemoveSign = () => {
    if (status === 'approved') {
      void handleSave('draft', { allowDowngradeApproved: true, clearSignature: true })
    } else {
      setSignature(undefined)
      toast.info('Đã gỡ chữ ký xem trước. Bấm "Lưu nháp" để lưu thay đổi.')
    }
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
  const [baseSnapshot, setBaseSnapshot] = useState<GiaoBanKSNK>(() => ({
    ...currentSessionData,
  }))

  const syncBaseSnapshot = (nextBase: GiaoBanKSNK) => {
    const copy = { ...nextBase }
    baseSessionRef.current = copy
    setBaseSnapshot(copy)
  }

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

  // Handle Save guard
  const isApprovedAndLocked = status === 'approved' && !isLeaderUnlocked

  const draftKey = buildDraftKey('ksnk', isNew ? 'new' : initialData?.id)
  const {
    isDirty,
    draftStatus,
    draftSavedAt,
    pendingDraft,
    flushDraft,
    clearDraft,
    consumePendingDraft,
    dismissPendingDraft,
  } = useFormDraftGuard<GiaoBanKSNK>({
    draftKey,
    currentData: currentSessionData,
    baseData: baseSnapshot,
    enabled: !isApprovedAndLocked,
    prepareForStorage: prepareSessionForDraft,
    restoreFromStorage: restoreSessionFromDraft,
  })

  const blocker = useUnsavedNavigationBlocker(isDirty && !isApprovedAndLocked, bypassBlockerRef)

  const handleRestoreDraft = () => {
    const restored = consumePendingDraft()
    if (restored) {
      applySessionToForm(restored)
      toast.success('Đã khôi phục bản nháp chưa lưu trên máy!')
    }
  }

  const handleDismissDraft = () => {
    dismissPendingDraft()
    toast.info('Đã bỏ qua bản nháp cục bộ.')
  }

  // Khi Realtime từ Supabase cập nhật initialData, tự động gộp ô chưa sửa và cảnh báo nếu xung đột
  useEffect(() => {
    if (isNew || !initialData || deletedOnServer) return
    if (initialData.updatedAt === baseSessionRef.current.updatedAt) return

    // Nếu máy khác vừa ký duyệt trong khi Nhân viên đang gõ dở -> lưu tạm để không mất chữ
    if (
      baseSessionRef.current.status !== 'approved' &&
      initialData.status === 'approved' &&
      !isLeaderUnlocked &&
      isDirty
    ) {
      flushDraft()
      toast.warning(
        'Biên bản này vừa được Lãnh đạo ký duyệt. Nội dung chưa lưu của bạn đã được lưu tạm trên máy!'
      )
    }

    const { merged, conflicts } = mergeKSNKSessionWithConflicts(
      baseSessionRef.current,
      currentSessionData,
      initialData
    )

    if (conflicts.length > 0) {
      setConflictState({
        conflicts,
        remote: initialData,
        targetId: initialData.id,
        pendingStatus: null,
      })
      return
    }

    applySessionToForm(merged)
    syncBaseSnapshot(initialData)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialData, isNew, deletedOnServer])

  const showApprovedToastWithLock = (code: string, isUpdate: boolean) => {
    toast.success(
      isUpdate
        ? `Đã cập nhật biên bản đã duyệt ${code}!`
        : `Đã ký duyệt và hoàn tất biên bản ${code}!`,
      {
        duration: 8000,
        action: {
          label: 'Khóa Lãnh Đạo ngay',
          onClick: () => {
            lockLeader()
            toast.info('Đã khóa quyền Lãnh đạo. Hệ thống trở về Chế độ Nhân viên.')
          },
        },
      }
    )
  }

  const handleSave = async (
    newStatus?: GiaoBanKSNK['status'],
    opts: { allowDowngradeApproved?: boolean; forceOverwrite?: boolean; clearSignature?: boolean } = {}
  ) => {
    if (isSaving) return
    if (isApprovedAndLocked) {
      toast.error('Biên bản đã được ký duyệt. Chỉ Lãnh đạo mới có quyền sửa đổi!')
      return
    }

    if (!sessionCode.trim()) {
      toast.error('Vui lòng nhập mã phiên giao ban!')
      return
    }

    const finalStatus = newStatus || status

    const validation = validateKSNKSession(
      { ...currentSessionData, sessionCode: sessionCode.trim(), status: finalStatus },
      finalStatus === 'approved' ? 'approve' : 'draft'
    )
    if (validation.errors.length > 0) {
      toast.error(validation.errors[0])
      return
    }
    if (validation.warnings.length > 0) {
      toast.warning(`Lưu ý: ${validation.warnings[0]}`)
    }

    const sessionId = initialData?.id || `gb-ksnk-${Date.now()}`

    let finalSignature = opts.clearSignature ? undefined : signature
    if (finalStatus === 'approved' && !finalSignature && hostName.trim()) {
      const leader = AUTHORIZED_LEADERS.find((l) => l.name === hostName)
      if (leader) {
        finalSignature = {
          signedBy: leader.name,
          roleTitle: leader.roleTitle,
          signatureDataUrl: leader.signatureDataUrl,
          signatureType: 'preset',
          signedAt: new Date().toISOString(),
        }
        setSignature(finalSignature)
      }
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
      if (isNew && !opts.forceOverwrite) {
        const result = await createOrMergeKSNKSession(baseSessionRef.current, payload)
        if (result.blockedByTrash) {
          toast.error(result.error || 'Mã phiên này đang nằm trong Thùng rác.')
          return
        }
        if (result.conflicts.length > 0) {
          setConflictState({
            conflicts: result.conflicts,
            remote: result.latestRemote || result.session,
            targetId: (result.latestRemote || result.session).id,
            pendingStatus: finalStatus,
            allowDowngradeApproved: opts.allowDowngradeApproved,
          })
          return
        }

        syncBaseSnapshot(result.session)
        clearDraft()
        if (!result.synced) {
          toast.warning(
            `Đã lưu tạm trên máy nhưng chưa đồng bộ được lên máy chủ${result.error ? ` (${result.error})` : ''}. Hệ thống sẽ tự đồng bộ lại khi có mạng!`
          )
        } else if (result.mergedIntoExisting) {
          toast.info(
            `Tuần ${result.session.weekNumber} đã được mở trước đó — đã tự động gộp số liệu của bạn vào phiên ${result.session.sessionCode}!`
          )
        } else if (finalStatus === 'approved' && isLeaderUnlocked) {
          showApprovedToastWithLock(result.session.sessionCode, false)
        } else {
          toast.success(`Đã tạo thành công phiên giao ban ${result.session.sessionCode}!`)
        }
        bypassBlockerRef.current = true
        navigate({ to: '/giao-ban/$id', params: { id: result.session.id } })
      } else {
        const wasApproved = status === 'approved'
        const result = await saveKSNKSessionWithDiff(
          sessionId,
          baseSessionRef.current,
          payload,
          {
            allowDowngradeApproved: opts.allowDowngradeApproved,
            forceOverwrite: opts.forceOverwrite,
          }
        )

        if (result.conflicts.length > 0 && result.latestRemote) {
          setConflictState({
            conflicts: result.conflicts,
            remote: result.latestRemote,
            targetId: result.latestRemote.id,
            pendingStatus: finalStatus,
            allowDowngradeApproved: opts.allowDowngradeApproved,
          })
          return
        }

        applySessionToForm(result.session)
        syncBaseSnapshot(result.session)
        clearDraft()
        if (!result.synced) {
          toast.warning(
            `Đã lưu tạm trên máy nhưng chưa đồng bộ được lên máy chủ${result.error ? ` (${result.error})` : ''}. Hệ thống sẽ tự đồng bộ lại khi có mạng!`
          )
        } else if (finalStatus === 'approved' && isLeaderUnlocked) {
          showApprovedToastWithLock(result.session.sessionCode, wasApproved)
        } else if (opts.allowDowngradeApproved) {
          toast.info(`Đã mở lại bản nháp cho phiên ${result.session.sessionCode}.`)
        } else {
          toast.success(`Đã lưu nháp biên bản ${result.session.sessionCode}!`)
        }
      }
    } finally {
      setIsSaving(false)
    }
  }

  const handleUseRemoteConflict = () => {
    if (!conflictState) return
    applySessionToForm(conflictState.remote)
    syncBaseSnapshot(conflictState.remote)
    clearDraft()
    setConflictState(null)
    toast.info('Đã cập nhật theo bản mới nhất trên máy chủ.')
  }

  const handleKeepLocalConflict = async () => {
    if (!conflictState) return
    const { targetId, pendingStatus, allowDowngradeApproved, remote } = conflictState
    setConflictState(null)

    // Gộp giữ nguyên mọi ô KHÔNG xung đột từ máy chủ, chỉ ưu tiên bản local ở đúng các ô xung đột
    const { merged } = mergeKSNKSessionWithConflicts(
      baseSessionRef.current,
      currentSessionData,
      remote,
      { allowDowngradeApproved }
    )

    if (pendingStatus === null) {
      applySessionToForm(merged)
      syncBaseSnapshot(remote)
      toast.info('Đã giữ số liệu bạn sửa và gộp thêm các mục khác từ máy chủ. Hãy bấm Lưu khi sẵn sàng.')
      return
    }

    setIsSaving(true)
    try {
      const payload: GiaoBanKSNK = {
        ...merged,
        id: targetId,
        createdAt: remote.createdAt,
        status: pendingStatus,
        updatedAt: new Date().toISOString(),
      }
      const result = await saveKSNKSessionWithDiff(targetId, baseSessionRef.current, payload, {
        allowDowngradeApproved,
        forceOverwrite: true,
      })
      applySessionToForm(result.session)
      syncBaseSnapshot(result.session)
      clearDraft()
      if (result.synced) {
        toast.success('Đã giữ lựa chọn của bạn và gộp đầy đủ các mục khác từ máy chủ!')
      } else {
        toast.warning('Đã lưu tạm bản của bạn trên máy, sẽ đồng bộ khi có mạng.')
      }
      if (isNew) {
        bypassBlockerRef.current = true
        navigate({ to: '/giao-ban/$id', params: { id: result.session.id } })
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
              <DraftStatusBadge
                status={draftStatus}
                savedAt={draftSavedAt}
                hidden={isApprovedAndLocked}
              />
            </div>
          </div>
        </div>

        {/* Actions Bar */}
        <div className='flex items-center gap-1.5 sm:gap-2 shrink-0'>
          {isLeaderUnlocked && !isNew && initialData?.id && (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={() => setAuditOpen(true)}
              className='h-8 text-xs font-medium rounded-lg px-2 text-slate-600 dark:text-slate-300'
              title='Xem lịch sử thay đổi biên bản'
            >
              <History className='w-3.5 h-3.5 sm:mr-1' />
              <span className='hidden md:inline'>Lịch sử</span>
            </Button>
          )}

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
              <span className='hidden sm:inline'>Xuất file Word</span>
              <span className='sm:hidden'>Word</span>
            </Button>
          )}

          {/* Nút Lưu nháp: chỉ hiện khi chưa ký duyệt (tránh Lãnh đạo bấm nhầm hạ trạng thái approved -> draft) */}
          {!isApprovedAndLocked && status !== 'approved' && (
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

          {/* Nút Mở lại bản nháp: chỉ hiện khi biên bản đã ký duyệt và đang mở khóa Lãnh đạo */}
          {isLeaderUnlocked && status === 'approved' && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={isSaving}
              onClick={() => setReopenConfirmOpen(true)}
              className='h-8 text-xs font-medium rounded-lg px-2.5 border-amber-300 text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300'
              title='Gỡ chữ ký và mở lại bản nháp để nhân viên nhập tiếp'
            >
              <RotateCcw className='w-3.5 h-3.5 sm:mr-1.5' />
              <span className='hidden sm:inline'>Mở lại nháp</span>
            </Button>
          )}

          {/* Nút Lưu & Hoàn tất / Lưu cập nhật: Chỉ Lãnh đạo */}
          {isLeaderUnlocked && (
            <Button
              type='button'
              size='sm'
              disabled={isSaving}
              onClick={() => void handleSave('approved')}
              className='h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-3.5 shadow-xs'
            >
              <Check className='w-3.5 h-3.5 mr-1.5' />
              <span>{status === 'approved' ? 'Lưu cập nhật' : 'Lưu & Hoàn tất'}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Cảnh báo nếu phiên bị xóa từ thiết bị khác trong lúc đang mở */}
      {deletedOnServer && (
        <div className='rounded-xl border border-rose-300 bg-rose-50/90 dark:border-rose-900 dark:bg-rose-950/40 p-3.5 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2 shadow-2xs'>
          <AlertTriangle className='w-4 h-4 text-rose-600 shrink-0 mt-0.5' />
          <span>
            Biên bản này vừa bị xóa trên máy chủ từ thiết bị khác. Toàn bộ số liệu đang hiển thị vẫn được giữ nguyên trên màn hình — bạn có thể bấm <strong>Lưu</strong> để tạo lại nếu cần.
          </span>
        </div>
      )}

      {/* Banner khôi phục bản nháp cục bộ nếu có */}
      {pendingDraft && !isApprovedAndLocked && (
        <DraftRestoreBanner
          savedAt={pendingDraft.savedAt}
          onRestore={handleRestoreDraft}
          onDismiss={handleDismissDraft}
        />
      )}

      {/* Cảnh báo chỉ đọc nếu biên bản đã ký duyệt và đang ở chế độ Nhân viên */}
      {isApprovedAndLocked && (
        <div className='rounded-xl border border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/50 dark:bg-emerald-950/30 p-3.5 text-xs text-emerald-900 dark:text-emerald-300 flex items-center gap-2 shadow-2xs'>
          <CheckCircle2 className='w-4 h-4 text-emerald-600 shrink-0' />
          <span>
            Biên bản này đã được Lãnh đạo ký duyệt hoàn tất. Ở chế độ Nhân viên, mọi ô nhập đã được khóa chỉ đọc.
          </span>
        </div>
      )}

      {/* Main Continuous Document Sheet (fieldset disabled khóa cứng toàn bộ input khi Nhân viên xem bản đã ký) */}
      <div className='bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm p-6 sm:p-10'>
        <fieldset
          disabled={isApprovedAndLocked}
          className='block min-w-0 border-0 p-0 m-0 divide-y divide-slate-200/80 dark:divide-slate-800 space-y-8'
        >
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
                disabled={isSaving}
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
                    <img
                      src={signature.signatureDataUrl}
                      alt='Chữ ký'
                      className='h-10 object-contain'
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        </fieldset>
      </div>

      <UnsavedChangesDialog
        open={blocker.status === 'blocked'}
        onStay={() => blocker.reset?.()}
        onLeaveKeepDraft={() => {
          flushDraft()
          bypassBlockerRef.current = true
          blocker.proceed?.()
        }}
        onLeaveDiscard={() => {
          clearDraft()
          bypassBlockerRef.current = true
          blocker.proceed?.()
        }}
      />

      <ConflictDialog
        open={Boolean(conflictState)}
        conflicts={conflictState?.conflicts || []}
        onCancel={() => setConflictState(null)}
        onUseRemote={handleUseRemoteConflict}
        onKeepLocal={() => void handleKeepLocalConflict()}
      />

      {!isNew && initialData?.id && (
        <AuditLogDialog
          sessionId={initialData.id}
          sessionCode={sessionCode}
          open={auditOpen}
          onOpenChange={setAuditOpen}
        />
      )}

      <AlertDialog open={reopenConfirmOpen} onOpenChange={setReopenConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className='text-base'>
              Mở lại bản nháp cho biên bản đã duyệt?
            </AlertDialogTitle>
            <AlertDialogDescription className='text-xs'>
              Chữ ký lãnh đạo hiện tại sẽ được gỡ bỏ và biên bản chuyển về trạng thái <strong>Bản nháp</strong> để các tổ tiếp tục chỉnh sửa.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setReopenConfirmOpen(false)
                void handleSave('draft', { allowDowngradeApproved: true, clearSignature: true })
              }}
              className='bg-amber-600 hover:bg-amber-700 text-white'
            >
              Đồng ý mở lại nháp
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
