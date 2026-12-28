import { useEffect, useRef, useState } from 'react'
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
  RotateCcw,
  AlertTriangle,
  History,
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
import { type GiaoBanNhaSach, type RankBItem, type SignatureData } from '../types'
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
  mergeNhaSachSessionWithConflicts,
} from '../utils/merge-session'
import { SignatureManager } from './signature-manager'
import { exportGiaoBanNhaSachToWord } from '../utils/export-word'
import {
  formatNhaSachSessionCode,
  getCurrentMonthAndYearVN,
  getTodayVN,
} from '../utils/date-utils'
import {
  clampNonNegativeInt,
  validateNhaSachSession,
  validateRankBScore,
} from '../utils/validation'

interface GiaoBanNhaSachFormProps {
  initialData?: GiaoBanNhaSach
  isNew?: boolean
  deletedOnServer?: boolean
}

interface ConflictState {
  conflicts: FieldConflict[]
  remote: GiaoBanNhaSach
  targetId: string
  pendingStatus: GiaoBanNhaSach['status'] | null
  allowDowngradeApproved?: boolean
}

export function GiaoBanNhaSachForm({
  initialData,
  isNew = false,
  deletedOnServer = false,
}: GiaoBanNhaSachFormProps) {
  const navigate = useNavigate()
  const { createOrMergeNhaSachSession, saveNhaSachSessionWithDiff } = useGiaoBanStore()

  const [{ month: currentMonth, year: currentYear }] = useState(() => getCurrentMonthAndYearVN())

  // State
  const { isLeaderUnlocked, lockLeader } = useAuthRoleStore()
  const [isSaving, setIsSaving] = useState(false)
  const [reopenConfirmOpen, setReopenConfirmOpen] = useState(false)
  const [auditOpen, setAuditOpen] = useState(false)
  const [conflictState, setConflictState] = useState<ConflictState | null>(null)
  const bypassBlockerRef = useRef(false)

  const [meetingDate, setMeetingDate] = useState(
    () => initialData?.meetingDate || getTodayVN()
  )
  const [month, setMonth] = useState(initialData?.month || currentMonth)
  const [year, setYear] = useState(initialData?.year || currentYear)
  const [sessionCode, setSessionCode] = useState(
    initialData?.sessionCode || formatNhaSachSessionCode(currentYear, currentMonth)
  )

  const handleDateChange = (newDate: string) => {
    setMeetingDate(newDate)
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(newDate)
    if (match) {
      const y = Number(match[1])
      const m = Number(match[2])
      setYear(y)
      setMonth(m)
      setSessionCode(formatNhaSachSessionCode(y, m))
    }
  }

  const handleMonthStep = (delta: number) => {
    const nextMonth = Math.min(12, Math.max(1, month + delta))
    setMonth(nextMonth)
    setSessionCode(formatNhaSachSessionCode(year, nextMonth))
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
    if (!validateRankBScore(parsedScore)) {
      toast.error('Điểm thi đua phải nằm trong khoảng từ 0 đến 100!')
      return
    }

    const newItem: RankBItem = {
      id: `rb-${Date.now()}`,
      fullName: newPersonName.trim(),
      score: parsedScore,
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

  // Chỉ cập nhật state cục bộ khi nạp file chữ ký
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
    createdAt: initialData?.createdAt || '',
    updatedAt: initialData?.updatedAt || '',
  }

  const baseSessionRef = useRef<GiaoBanNhaSach>(
    initialData ? { ...initialData } : { ...currentSessionData }
  )
  const [baseSnapshot, setBaseSnapshot] = useState<GiaoBanNhaSach>(() => ({
    ...currentSessionData,
  }))

  const syncBaseSnapshot = (nextBase: GiaoBanNhaSach) => {
    const copy = { ...nextBase }
    baseSessionRef.current = copy
    setBaseSnapshot(copy)
  }

  const applySessionToForm = (s: GiaoBanNhaSach) => {
    setMeetingDate(s.meetingDate)
    setMonth(s.month)
    setYear(s.year)
    setSessionCode(s.sessionCode)
    setHostName(s.hostName)
    setAttendeesCount(s.attendeesCount)
    setAbsentCount(s.absentCount)
    setAbsentNames(s.absentNames || '')
    setStatus(s.status)
    setOtherIssues(s.otherIssues || '')
    setNhanXet(s.nhanXet || '')
    setRankingListB(s.rankingListB || [])
    setSignature(s.signature)
  }

  const isApprovedAndLocked = status === 'approved' && !isLeaderUnlocked

  const draftKey = buildDraftKey('nha_sach', isNew ? 'new' : initialData?.id)
  const {
    isDirty,
    draftStatus,
    draftSavedAt,
    pendingDraft,
    flushDraft,
    clearDraft,
    consumePendingDraft,
    dismissPendingDraft,
  } = useFormDraftGuard<GiaoBanNhaSach>({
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

  // Đồng bộ Realtime cho Tổ Nhà Sạch (tránh ghi đè âm thầm giữa 2 máy Lãnh đạo)
  useEffect(() => {
    if (isNew || !initialData || deletedOnServer) return
    if (initialData.updatedAt === baseSessionRef.current.updatedAt) return

    const { merged, conflicts } = mergeNhaSachSessionWithConflicts(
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

  const showApprovedToastWithLock = (isUpdate: boolean) => {
    toast.success(
      isUpdate
        ? 'Đã cập nhật biên bản giao ban Tổ Nhà Sạch!'
        : 'Đã ký duyệt và hoàn tất biên bản giao ban Tổ Nhà Sạch!',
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
    newStatus?: GiaoBanNhaSach['status'],
    opts: { allowDowngradeApproved?: boolean; forceOverwrite?: boolean; clearSignature?: boolean } = {}
  ) => {
    if (isSaving) return
    if (isApprovedAndLocked) {
      toast.error('Biên bản đã được ký duyệt. Chỉ Lãnh đạo mới có quyền sửa đổi!')
      return
    }

    const finalStatus = newStatus || status

    const validation = validateNhaSachSession(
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

    const sessionId = initialData?.id || `gb-ns-${Date.now()}`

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
      createdAt: initialData?.createdAt || '',
      updatedAt: new Date().toISOString(),
    }

    setIsSaving(true)
    try {
      if (isNew && !opts.forceOverwrite) {
        const result = await createOrMergeNhaSachSession(baseSessionRef.current, payload)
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
            `Tháng ${result.session.month}/${result.session.year} đã được tạo trước đó — đã tự động gộp vào phiên ${result.session.sessionCode}!`
          )
        } else if (finalStatus === 'approved' && isLeaderUnlocked) {
          showApprovedToastWithLock(false)
        } else {
          toast.success('Đã tạo thành công biên bản giao ban Tổ Nhà Sạch!')
        }
        bypassBlockerRef.current = true
        navigate({ to: '/giao-ban/$id', params: { id: result.session.id } })
      } else {
        const wasApproved = status === 'approved'
        const result = await saveNhaSachSessionWithDiff(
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
          showApprovedToastWithLock(wasApproved)
        } else if (opts.allowDowngradeApproved) {
          toast.info(`Đã mở lại bản nháp cho phiên ${result.session.sessionCode}.`)
        } else {
          toast.success('Đã lưu nháp biên bản giao ban Tổ Nhà Sạch!')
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

    const { merged } = mergeNhaSachSessionWithConflicts(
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
      const payload: GiaoBanNhaSach = {
        ...merged,
        id: targetId,
        createdAt: remote.createdAt,
        status: pendingStatus,
        updatedAt: new Date().toISOString(),
      }
      const result = await saveNhaSachSessionWithDiff(targetId, baseSessionRef.current, payload, {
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
              <span className='hidden sm:inline'>Xuất file Word</span>
              <span className='sm:hidden'>Word</span>
            </Button>
          )}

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

          {isLeaderUnlocked && status === 'approved' && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={isSaving}
              onClick={() => setReopenConfirmOpen(true)}
              className='h-8 text-xs font-medium rounded-lg px-2.5 border-amber-300 text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300'
            >
              <RotateCcw className='w-3.5 h-3.5 sm:mr-1.5' />
              <span className='hidden sm:inline'>Mở lại nháp</span>
            </Button>
          )}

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

      {/* Cảnh báo nếu phiên bị xóa từ thiết bị khác */}
      {deletedOnServer && (
        <div className='rounded-xl border border-rose-300 bg-rose-50/90 dark:border-rose-900 dark:bg-rose-950/40 p-3.5 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2 shadow-2xs'>
          <AlertTriangle className='w-4 h-4 text-rose-600 shrink-0 mt-0.5' />
          <span>
            Biên bản này vừa bị xóa trên máy chủ từ thiết bị khác. Số liệu trên màn hình vẫn được giữ nguyên — bấm <strong>Lưu</strong> để tạo lại nếu cần.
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
            Biên bản này đã được Lãnh đạo ký duyệt hoàn tất. Ở chế độ Nhân viên, dữ liệu chỉ có thể xem, không thể thay đổi.
          </span>
        </div>
      )}

      {/* Main Continuous Document Sheet */}
      <div className='bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm p-6 sm:p-10'>
        <fieldset
          disabled={isApprovedAndLocked}
          className='block min-w-0 border-0 p-0 m-0 divide-y divide-slate-200/80 dark:divide-slate-800 space-y-8'
        >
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
                    onClick={() => handleMonthStep(-1)}
                    className='h-10 w-9 flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-100 text-xs shadow-2xs disabled:opacity-50'
                  >
                    -
                  </button>
                  <div className='flex-1 h-10 flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-600 font-bold text-xs text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 shadow-2xs'>
                    Tháng {month}
                  </div>
                  <button
                    type='button'
                    onClick={() => handleMonthStep(1)}
                    className='h-10 w-9 flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-100 text-xs shadow-2xs disabled:opacity-50'
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Người chủ trì */}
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
                        onChange={(e) => setAttendeesCount(clampNonNegativeInt(e.target.value))}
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
                        onChange={(e) => setAbsentCount(clampNonNegativeInt(e.target.value))}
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
                disabled={isSaving}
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
              Chữ ký lãnh đạo hiện tại sẽ được gỡ bỏ và biên bản chuyển về trạng thái <strong>Bản nháp</strong> để chỉnh sửa lại.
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
