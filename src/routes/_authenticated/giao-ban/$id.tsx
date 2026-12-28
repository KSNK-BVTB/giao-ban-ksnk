import { useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useGiaoBanStore } from '@/features/giao-ban/stores/use-giao-ban-store'
import { useAuthRoleStore } from '@/features/giao-ban/stores/use-auth-role-store'
import { type GiaoBanSession, isKSNKSession, isNhaSachSession } from '@/features/giao-ban/types'
import { GiaoBanKSNKForm } from '@/features/giao-ban/components/giao-ban-ksnk-form'
import { GiaoBanNhaSachForm } from '@/features/giao-ban/components/giao-ban-nha-sach-form'
import { LeaderOnlyGuard } from '@/features/giao-ban/components/leader-only-guard'

export const Route = createFileRoute('/_authenticated/giao-ban/$id')({
  component: GiaoBanDetailPage,
})

function GiaoBanDetailPage() {
  const { id } = Route.useParams()
  const session = useGiaoBanStore((s) => s.sessions.find((item) => item.id === id))
  const isLoading = useGiaoBanStore((s) => s.isLoading)
  const hasLoadedOnce = useGiaoBanStore((s) => s.hasLoadedOnce)
  const { isLeaderUnlocked } = useAuthRoleStore()

  // Giữ snapshot phiên cuối cùng đã mở để không unmount mất dữ liệu nếu máy khác lỡ xóa phiên
  const [cached, setCached] = useState<{ id: string; session: GiaoBanSession } | null>(
    session ? { id, session } : null
  )

  if (session && (cached?.id !== id || cached.session !== session)) {
    setCached({ id, session })
  }

  const activeSession = session ?? (cached?.id === id ? cached.session : undefined)
  const deletedOnServer = Boolean(!session && activeSession && hasLoadedOnce && !isLoading)

  if (!activeSession && (isLoading || !hasLoadedOnce)) {
    return (
      <div className='flex-1 p-12 max-w-lg mx-auto text-center space-y-3'>
        <Loader2 className='h-8 w-8 animate-spin text-teal-600 mx-auto' />
        <p className='text-xs text-slate-500 font-medium'>
          Đang tải dữ liệu phiên giao ban từ máy chủ...
        </p>
      </div>
    )
  }

  if (!activeSession) {
    return (
      <div className='flex-1 p-8 max-w-lg mx-auto text-center space-y-4'>
        <div className='mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/50'>
          <AlertCircle className='h-6 w-6' />
        </div>
        <h2 className='text-lg font-bold text-slate-900 dark:text-white'>
          Không tìm thấy phiên giao ban
        </h2>
        <p className='text-xs text-slate-500'>
          Phiên giao ban có mã <code>{id}</code> không tồn tại trên hệ thống.
        </p>
        <Button asChild size='sm' className='bg-emerald-600 hover:bg-emerald-700 text-white'>
          <Link to='/giao-ban'>Quay lại danh sách</Link>
        </Button>
      </div>
    )
  }

  // Chặn Nhân viên mở trực tiếp biên bản Tổ Nhà Sạch qua URL
  if (isNhaSachSession(activeSession) && !isLeaderUnlocked) {
    return (
      <LeaderOnlyGuard
        title='Giao Ban Tổ Nhà Sạch — Dành Riêng Cho Lãnh Đạo'
        description='Biên bản Giao ban Tổ Nhà Sạch chỉ dành cho Lãnh đạo Khoa truy cập và chỉnh sửa. Vui lòng mở khóa bằng mã PIN để xem.'
      />
    )
  }

  return (
    <div className='w-full max-w-5xl mx-auto'>
      {isKSNKSession(activeSession) ? (
        <GiaoBanKSNKForm
          key={activeSession.id}
          initialData={activeSession}
          deletedOnServer={deletedOnServer}
        />
      ) : (
        <GiaoBanNhaSachForm
          key={activeSession.id}
          initialData={activeSession}
          deletedOnServer={deletedOnServer}
        />
      )}
    </div>
  )
}
