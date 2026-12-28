import { useEffect, useMemo, useState } from 'react'
import { History, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  fetchSessionAuditLogsFromSupabase,
  isSupabaseConfigured,
} from '@/lib/supabase'
import { useGiaoBanStore } from '../stores/use-giao-ban-store'
import { type AuditAction, type SessionAuditLog } from '../types'

interface AuditLogDialogProps {
  sessionId: string
  sessionCode: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

const ACTION_LABELS: Record<AuditAction, { label: string; color: string }> = {
  create: { label: 'Tạo mới', color: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300' },
  update: { label: 'Cập nhật', color: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200' },
  approve: { label: 'Ký duyệt / Lưu bản duyệt', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
  unapprove: { label: 'Mở lại bản nháp', color: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
  soft_delete: { label: 'Chuyển vào Thùng rác', color: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
  restore: { label: 'Khôi phục', color: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300' },
  hard_delete: { label: 'Xóa vĩnh viễn', color: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
}

export function AuditLogDialog({
  sessionId,
  sessionCode,
  open,
  onOpenChange,
}: AuditLogDialogProps) {
  const allAuditLogs = useGiaoBanStore((s) => s.auditLogs)
  const localLogs = useMemo(
    () => allAuditLogs.filter((l) => l.sessionId === sessionId),
    [allAuditLogs, sessionId]
  )
  const [remoteLogs, setRemoteLogs] = useState<SessionAuditLog[] | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!open || !isSupabaseConfigured) return
    let active = true
    const load = async () => {
      setIsLoading(true)
      const res = await fetchSessionAuditLogsFromSupabase(sessionId)
      if (!active) return
      setRemoteLogs(res.supported ? res.logs : null)
      setIsLoading(false)
    }
    void load()
    return () => {
      active = false
    }
  }, [open, sessionId])

  const displayLogs = remoteLogs && remoteLogs.length > 0 ? remoteLogs : localLogs

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-lg max-h-[80vh] flex flex-col'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2 text-base font-bold'>
            <History className='w-4 h-4 text-teal-600' />
            <span>Lịch sử thay đổi</span>
          </DialogTitle>
          <DialogDescription className='text-xs'>
            Biên bản: <strong className='text-slate-900 dark:text-white'>{sessionCode}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className='flex-1 overflow-y-auto space-y-2 pr-1'>
          {isLoading ? (
            <div className='py-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2'>
              <Loader2 className='w-4 h-4 animate-spin text-teal-600' />
              <span>Đang tải lịch sử...</span>
            </div>
          ) : displayLogs.length === 0 ? (
            <div className='py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl'>
              Chưa có lịch sử thao tác nào được ghi nhận cho phiên này.
            </div>
          ) : (
            displayLogs.map((log) => {
              const meta = ACTION_LABELS[log.action] || {
                label: log.action,
                color: 'bg-slate-200 text-slate-800',
              }
              return (
                <div
                  key={log.id}
                  className='rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1 bg-slate-50/50 dark:bg-slate-900/40'
                >
                  <div className='flex items-center justify-between gap-2 flex-wrap'>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${meta.color}`}>
                      {meta.label}
                    </span>
                    <span className='text-[11px] text-slate-500 tabular-nums'>
                      {new Date(log.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  {(log.actorName || log.actorRole) && (
                    <div className='text-[11px] text-slate-600 dark:text-slate-300'>
                      Thực hiện: <strong>{log.actorName || 'Không rõ'}</strong>
                      {log.actorRole ? ` (${log.actorRole})` : ''}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
