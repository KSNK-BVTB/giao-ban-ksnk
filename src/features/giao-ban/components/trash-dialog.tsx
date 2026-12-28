import { useEffect, useState } from 'react'
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useGiaoBanStore } from '../stores/use-giao-ban-store'
import { type GiaoBanSession } from '../types'
import { formatDateVN } from '../utils/date-utils'

interface TrashDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function TrashDialog({ open, onOpenChange }: TrashDialogProps) {
  const {
    deletedSessions,
    trashSupported,
    fetchTrash,
    restoreSession,
    permanentlyDeleteSession,
  } = useGiaoBanStore()
  const [confirmTarget, setConfirmTarget] = useState<GiaoBanSession | null>(null)
  const [confirmCode, setConfirmCode] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      void fetchTrash()
    }
  }, [open, fetchTrash])

  const handleRestore = async (session: GiaoBanSession) => {
    setBusyId(session.id)
    try {
      const res = await restoreSession(session.id)
      if (res.synced) {
        toast.success(`Đã khôi phục phiên ${session.sessionCode}!`)
      } else {
        toast.warning(`Đã khôi phục tạm ${session.sessionCode} trên máy.`)
      }
    } finally {
      setBusyId(null)
    }
  }

  const handlePermanentDelete = async () => {
    if (!confirmTarget) return
    if (confirmCode.trim() !== confirmTarget.sessionCode) return
    setBusyId(confirmTarget.id)
    try {
      const res = await permanentlyDeleteSession(confirmTarget.id)
      if (res.synced) {
        toast.success(`Đã xóa vĩnh viễn phiên ${confirmTarget.sessionCode}.`)
      } else {
        toast.warning(`Đã xóa khỏi máy, sẽ đồng bộ xóa lên máy chủ khi có mạng.`)
      }
      setConfirmTarget(null)
      setConfirmCode('')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-2xl max-h-[85vh] flex flex-col'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2 text-base font-bold'>
            <Trash2 className='w-4 h-4 text-amber-600' />
            <span>Thùng rác ({deletedSessions.length})</span>
          </DialogTitle>
          <DialogDescription className='text-xs'>
            Các biên bản đã xóa mềm được lưu giữ tại đây để phòng trường hợp xóa nhầm.
          </DialogDescription>
        </DialogHeader>

        {!trashSupported && (
          <div className='rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2'>
            <AlertTriangle className='w-4 h-4 text-amber-600 shrink-0 mt-0.5' />
            <span>
              Supabase chưa chạy migration Phase 4 (`supabase/migrations/20261228_phase4_soft_delete_and_audit.sql`). Thùng rác hiện đang lưu cục bộ trên trình duyệt này.
            </span>
          </div>
        )}

        <div className='flex-1 overflow-y-auto space-y-2 pr-1'>
          {deletedSessions.length === 0 ? (
            <div className='py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl'>
              Thùng rác đang trống.
            </div>
          ) : (
            deletedSessions.map((session) => (
              <div
                key={session.id}
                className='rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/40'
              >
                <div className='space-y-0.5 min-w-0'>
                  <div className='text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap'>
                    <span>{session.sessionCode}</span>
                    <span className='px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'>
                      {session.type === 'ksnk' ? 'KSNK' : 'Nhà Sạch'}
                    </span>
                  </div>
                  <div className='text-[11px] text-slate-500'>
                    Ngày họp: {formatDateVN(session.meetingDate)}
                    {session.deletedAt
                      ? ` • Đã xóa lúc ${new Date(session.deletedAt).toLocaleString('vi-VN')}`
                      : ''}
                  </div>
                </div>
                <div className='flex items-center gap-2 shrink-0'>
                  <Button
                    type='button'
                    size='sm'
                    variant='outline'
                    disabled={busyId === session.id}
                    onClick={() => void handleRestore(session)}
                    className='h-8 text-xs gap-1.5 text-emerald-700 border-emerald-300 hover:bg-emerald-50 dark:text-emerald-300 dark:border-emerald-800'
                  >
                    <RotateCcw className='w-3.5 h-3.5' />
                    <span>Khôi phục</span>
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    variant='ghost'
                    disabled={busyId === session.id}
                    onClick={() => {
                      setConfirmTarget(session)
                      setConfirmCode('')
                    }}
                    className='h-8 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                  >
                    Xóa vĩnh viễn
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {confirmTarget && (
          <div className='rounded-xl border border-rose-300 bg-rose-50/90 dark:border-rose-900 dark:bg-rose-950/40 p-3.5 space-y-2.5'>
            <div className='text-xs text-rose-900 dark:text-rose-200'>
              Hành động này <strong>không thể hoàn tác</strong>. Vui lòng nhập chính xác mã phiên{' '}
              <code className='px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 font-bold'>
                {confirmTarget.sessionCode}
              </code>{' '}
              để xác nhận xóa vĩnh viễn:
            </div>
            <div className='flex flex-col sm:flex-row gap-2'>
              <Input
                value={confirmCode}
                onChange={(e) => setConfirmCode(e.target.value)}
                placeholder={confirmTarget.sessionCode}
                className='h-9 text-xs bg-white dark:bg-slate-900'
              />
              <div className='flex gap-2 shrink-0'>
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  onClick={() => {
                    setConfirmTarget(null)
                    setConfirmCode('')
                  }}
                >
                  Hủy
                </Button>
                <Button
                  type='button'
                  size='sm'
                  disabled={
                    confirmCode.trim() !== confirmTarget.sessionCode ||
                    busyId === confirmTarget.id
                  }
                  onClick={() => void handlePermanentDelete()}
                  className='bg-rose-600 hover:bg-rose-700 text-white'
                >
                  Xóa vĩnh viễn
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
