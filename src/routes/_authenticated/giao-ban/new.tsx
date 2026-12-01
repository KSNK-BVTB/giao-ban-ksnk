import { createFileRoute } from '@tanstack/react-router'
import { GiaoBanKSNKForm } from '@/features/giao-ban/components/giao-ban-ksnk-form'
import { GiaoBanNhaSachForm } from '@/features/giao-ban/components/giao-ban-nha-sach-form'

export const Route = createFileRoute('/_authenticated/giao-ban/new')({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      type: (search.type as 'ksnk' | 'nha_sach') || 'ksnk',
    }
  },
  component: GiaoBanNewPage,
})

function GiaoBanNewPage() {
  const { type } = Route.useSearch()

  return (
    <div className='w-full max-w-5xl mx-auto'>
      {type === 'ksnk' ? (
        <GiaoBanKSNKForm isNew={true} />
      ) : (
        <GiaoBanNhaSachForm isNew={true} />
      )}
    </div>
  )
}
