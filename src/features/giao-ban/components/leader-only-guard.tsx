import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { KeyRound, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LeaderUnlockDialog } from './leader-unlock-dialog'

interface LeaderOnlyGuardProps {
  title?: string
  description?: string
}

export function LeaderOnlyGuard({
  title = 'Khu Vực Dành Cho Lãnh Đạo Khoa',
  description = 'Trang này chỉ dành cho Lãnh đạo Khoa. Vui lòng mở khóa bằng mã PIN để truy cập.',
}: LeaderOnlyGuardProps) {
  const [isUnlockOpen, setIsUnlockOpen] = useState(false)

  return (
    <div className='max-w-md mx-auto my-12 p-8 text-center space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm'>
      <div className='mx-auto w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 border border-amber-200 dark:border-amber-800'>
        <ShieldAlert className='w-6 h-6' />
      </div>
      <h2 className='text-base font-bold text-slate-900 dark:text-white'>
        {title}
      </h2>
      <p className='text-xs text-slate-500 leading-relaxed'>
        {description}
      </p>
      <div className='pt-2 flex flex-col sm:flex-row gap-2 justify-center'>
        <Button asChild variant='outline' size='sm'>
          <Link to='/giao-ban'>Về Cổng Nhập Liệu</Link>
        </Button>
        <Button
          size='sm'
          className='bg-teal-700 hover:bg-teal-800 text-white gap-1.5'
          onClick={() => setIsUnlockOpen(true)}
        >
          <KeyRound className='w-3.5 h-3.5' />
          <span>Mở khóa Lãnh đạo</span>
        </Button>
      </div>
      <LeaderUnlockDialog open={isUnlockOpen} onOpenChange={setIsUnlockOpen} />
    </div>
  )
}
