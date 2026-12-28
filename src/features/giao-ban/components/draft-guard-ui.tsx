import { AlertTriangle, History, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { type DraftStatus, formatDraftTime } from '../hooks/use-form-draft-guard'

interface DraftStatusBadgeProps {
  status: DraftStatus
  savedAt: string | null
  hidden?: boolean
}

export function DraftStatusBadge({ status, savedAt, hidden = false }: DraftStatusBadgeProps) {
  if (hidden || status === 'clean') return null

  if (status === 'dirty') {
    return (
      <span className='hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shrink-0'>
        <span className='w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse' />
        Chưa lưu
      </span>
    )
  }

  const timeLabel = savedAt ? formatDraftTime(savedAt) : ''
  return (
    <span
      className='hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800 shrink-0'
      title='Đã tự động lưu tạm trên máy này. Hãy bấm Lưu nháp / Hoàn tất để đồng bộ lên máy chủ.'
    >
      <span className='w-1.5 h-1.5 rounded-full bg-sky-500' />
      Lưu tạm {timeLabel ? `(${timeLabel})` : ''}
    </span>
  )
}

interface DraftRestoreBannerProps {
  savedAt: string
  onRestore: () => void
  onDismiss: () => void
}

export function DraftRestoreBanner({
  savedAt,
  onRestore,
  onDismiss,
}: DraftRestoreBannerProps) {
  const timeLabel = formatDraftTime(savedAt)

  return (
    <div className='rounded-xl border border-sky-200 bg-sky-50/90 dark:border-sky-900/60 dark:bg-sky-950/40 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs'>
      <div className='flex items-start sm:items-center gap-2.5 text-xs text-sky-950 dark:text-sky-200'>
        <History className='w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5 sm:mt-0' />
        <span>
          Phát hiện bản nháp chưa lưu lên máy chủ từ lần nhập trước
          {timeLabel ? <strong> (lúc {timeLabel})</strong> : null}. Bạn có muốn khôi phục lại không?
        </span>
      </div>
      <div className='flex items-center gap-2 shrink-0'>
        <Button
          type='button'
          size='sm'
          onClick={onRestore}
          className='h-8 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white gap-1.5'
        >
          <RotateCcw className='w-3.5 h-3.5' />
          <span>Khôi phục</span>
        </Button>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={onDismiss}
          className='h-8 text-xs border-sky-300 text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:text-sky-200 dark:hover:bg-sky-900/50 gap-1.5'
        >
          <Trash2 className='w-3.5 h-3.5' />
          <span>Bỏ qua</span>
        </Button>
      </div>
    </div>
  )
}

interface UnsavedChangesDialogProps {
  open: boolean
  onStay: () => void
  onLeaveKeepDraft: () => void
  onLeaveDiscard: () => void
}

export function UnsavedChangesDialog({
  open,
  onStay,
  onLeaveKeepDraft,
  onLeaveDiscard,
}: UnsavedChangesDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onStay()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className='flex items-center gap-3'>
            <div className='flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 shrink-0'>
              <AlertTriangle className='h-5 w-5' />
            </div>
            <div>
              <AlertDialogTitle className='text-base'>
                Bạn có thay đổi chưa lưu lên máy chủ
              </AlertDialogTitle>
              <AlertDialogDescription className='text-xs mt-1'>
                Nếu rời trang lúc này, các máy tính khác sẽ chưa nhận được số liệu bạn vừa nhập.
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className='flex-col sm:flex-row gap-2 sm:gap-2'>
          <Button type='button' variant='outline' size='sm' onClick={onLeaveDiscard} className='text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40'>
            Bỏ thay đổi & rời trang
          </Button>
          <Button type='button' variant='secondary' size='sm' onClick={onLeaveKeepDraft}>
            Lưu tạm & rời trang
          </Button>
          <Button type='button' size='sm' onClick={onStay} className='bg-teal-700 hover:bg-teal-800 text-white'>
            Ở lại tiếp tục nhập
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
