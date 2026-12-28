import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { type FieldConflict, formatConflictValue } from '../utils/merge-session'

interface ConflictDialogProps {
  open: boolean
  conflicts: FieldConflict[]
  onCancel: () => void
  onUseRemote: () => void
  onKeepLocal: () => void
}

export function ConflictDialog({
  open,
  conflicts,
  onCancel,
  onUseRemote,
  onKeepLocal,
}: ConflictDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCancel()
      }}
    >
      <AlertDialogContent className='max-w-lg'>
        <AlertDialogHeader>
          <div className='flex items-center gap-3'>
            <div className='flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 shrink-0'>
              <AlertTriangle className='h-5 w-5' />
            </div>
            <div>
              <AlertDialogTitle className='text-base'>
                Phát hiện xung đột dữ liệu giữa 2 máy
              </AlertDialogTitle>
              <AlertDialogDescription className='text-xs mt-1'>
                Một máy khác vừa sửa đúng {conflicts.length} mục giống bạn. Vui lòng chọn giá trị muốn giữ lại:
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>

        <div className='max-h-60 overflow-y-auto space-y-2 my-1 pr-1'>
          {conflicts.map((conflict) => (
            <div
              key={conflict.path}
              className='rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 text-xs space-y-1.5 bg-slate-50/70 dark:bg-slate-900/50'
            >
              <div className='font-semibold text-slate-900 dark:text-slate-100'>
                {conflict.label}
              </div>
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                <div className='rounded bg-sky-50 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800 px-2 py-1'>
                  <div className='text-[10px] font-semibold uppercase text-sky-700 dark:text-sky-300'>
                    Của bạn
                  </div>
                  <div className='text-slate-800 dark:text-slate-100 break-words'>
                    {formatConflictValue(conflict.localValue)}
                  </div>
                </div>
                <div className='rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 px-2 py-1'>
                  <div className='text-[10px] font-semibold uppercase text-emerald-700 dark:text-emerald-300'>
                    Trên máy chủ
                  </div>
                  <div className='text-slate-800 dark:text-slate-100 break-words'>
                    {formatConflictValue(conflict.remoteValue)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <AlertDialogFooter className='flex-col sm:flex-row gap-2'>
          <Button type='button' variant='outline' size='sm' onClick={onCancel}>
            Đóng xem lại
          </Button>
          <Button
            type='button'
            variant='secondary'
            size='sm'
            onClick={onUseRemote}
          >
            Lấy bản trên máy chủ
          </Button>
          <Button
            type='button'
            size='sm'
            onClick={onKeepLocal}
            className='bg-teal-700 hover:bg-teal-800 text-white'
          >
            Giữ bản của tôi
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
