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
import { AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { useGiaoBanStore } from '../stores/use-giao-ban-store'
import { GiaoBanSession } from '../types'

interface DeleteSessionDialogProps {
  session: GiaoBanSession | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DeleteSessionDialog({
  session,
  open,
  onOpenChange,
}: DeleteSessionDialogProps) {
  const { deleteSession } = useGiaoBanStore()

  if (!session) return null

  const handleDelete = () => {
    deleteSession(session.id)
    toast.success(`Đã xóa thành công phiên giao ban ${session.sessionCode}`)
    onOpenChange(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className='flex items-center gap-3'>
            <div className='flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'>
              <AlertTriangle className='h-5 w-5' />
            </div>
            <div>
              <AlertDialogTitle className='text-base'>
                Xác nhận xóa phiên giao ban?
              </AlertDialogTitle>
              <AlertDialogDescription className='text-xs mt-1'>
                Mã phiên: <strong className='text-slate-900 dark:text-white'>{session.sessionCode}</strong> ({session.meetingDate})
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <p className='text-sm text-slate-600 dark:text-slate-300 my-2'>
          Hành động này không thể hoàn tác. Toàn bộ số liệu các tổ và chữ ký lãnh đạo của phiên giao ban này sẽ bị xóa khỏi hệ thống.
        </p>
        <AlertDialogFooter>
          <AlertDialogCancel>Hủy bỏ</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className='bg-rose-600 hover:bg-rose-700 text-white dark:bg-rose-600 dark:hover:bg-rose-700'
          >
            Đồng ý xóa
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
