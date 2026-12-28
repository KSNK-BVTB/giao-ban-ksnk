import { createFileRoute } from '@tanstack/react-router'
import { useAuthRoleStore } from '@/features/giao-ban/stores/use-auth-role-store'
import { GiaoBanKSNKForm } from '@/features/giao-ban/components/giao-ban-ksnk-form'
import { GiaoBanNhaSachForm } from '@/features/giao-ban/components/giao-ban-nha-sach-form'
import { LeaderOnlyGuard } from '@/features/giao-ban/components/leader-only-guard'

export const Route = createFileRoute('/_authenticated/giao-ban/new')({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      type: search.type === 'nha_sach' ? ('nha_sach' as const) : ('ksnk' as const),
    }
  },
  component: GiaoBanNewPage,
})

function GiaoBanNewPage() {
  const { type } = Route.useSearch()
  const { isLeaderUnlocked } = useAuthRoleStore()

  if (type === 'nha_sach' && !isLeaderUnlocked) {
    return (
      <LeaderOnlyGuard
        title='Giao Ban Tổ Nhà Sạch — Dành Riêng Cho Lãnh Đạo'
        description='Biên bản Giao ban Tổ Nhà Sạch do Lãnh đạo Khoa trực tiếp mở và nhập trong cuộc họp cuối tháng. Vui lòng mở khóa bằng mã PIN để tiếp tục.'
      />
    )
  }

  return (
    <div className='w-full max-w-5xl mx-auto'>
      {type === 'ksnk' ? (
        <GiaoBanKSNKForm key='new-ksnk' isNew={true} />
      ) : (
        <GiaoBanNhaSachForm key='new-nha-sach' isNew={true} />
      )}
    </div>
  )
}
