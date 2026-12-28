import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useGiaoBanStore } from '../stores/use-giao-ban-store'
import { type GiaoBanSession } from '../types'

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
  const [isDeleting, setIsDeleting] = useState(false)

  if (!session) return null

  const handleDelete = async () => {
    if (isDeleting) return
    setIsDeleting(true)
    try {
      const res = await deleteSession(session.id)
      if (res.synced) {
        toast.success(
          `Đã chuyển phiên ${session.sessionCode} vào Thùng rác. Bạn có thể khôi phục bất kỳ lúc nào.`
        )
      } else if (res.code === 'MIGRATION_MISSING') {
        toast.warning(
          `Đã chuyển tạm ${session.sessionCode} vào Thùng rác trên máy. Hãy chạy file migration Phase 4 trên Supabase để đồng bộ Thùng rác giữa các máy.`
        )
      } else {
        toast.warning(
          `Đã chuyển tạm ${session.sessionCode} vào Thùng rác trên máy, chưa đồng bộ được lên máy chủ.`
        )
      }
      onOpenChange(false)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className='flex items-center gap-3'>
            <div className='flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'>
              <Trash2 className='h-5 w-5' />
            </div>
            <div>
              <AlertDialogTitle className='text-base'>
                Chuyển phiên giao ban vào Thùng rác?
              </AlertDialogTitle>
              <AlertDialogDescription className='text-xs mt-1'>
                Mã phiên: <strong className='text-slate-900 dark:text-white'>{session.sessionCode}</strong> ({session.meetingDate})
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <p className='text-sm text-slate-600 dark:text-slate-300 my-2'>
          Biên bản sẽ được ẩn khỏi danh sách chính và chuyển vào <strong>Thùng rác</strong>. Lãnh đạo có thể <strong>Khôi phục</strong> lại hoặc xóa vĩnh viễn bất kỳ lúc nào.
        </p>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Hủy bỏ</AlertDialogCancel>
          <Button
            type='button'
            disabled={isDeleting}
            onClick={() => void handleDelete()}
            className='bg-amber-600 hover:bg-amber-700 text-white'
          >
            {isDeleting ? 'Đang chuyển...' : 'Chuyển vào Thùng rác'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
