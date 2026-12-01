import { createFileRoute, Link } from '@tanstack/react-router'
import { AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useGiaoBanStore } from '@/features/giao-ban/stores/use-giao-ban-store'
import { isKSNKSession } from '@/features/giao-ban/types'
import { GiaoBanKSNKForm } from '@/features/giao-ban/components/giao-ban-ksnk-form'
import { GiaoBanNhaSachForm } from '@/features/giao-ban/components/giao-ban-nha-sach-form'

export const Route = createFileRoute('/_authenticated/giao-ban/$id')({
  component: GiaoBanDetailPage,
})

function GiaoBanDetailPage() {
  const { id } = Route.useParams()
  const { getSessionById } = useGiaoBanStore()

  const session = getSessionById(id)

  if (!session) {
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

  return (
    <div className='w-full max-w-5xl mx-auto'>
      {isKSNKSession(session) ? (
        <GiaoBanKSNKForm initialData={session} />
      ) : (
        <GiaoBanNhaSachForm initialData={session} />
      )}
    </div>
  )
}
