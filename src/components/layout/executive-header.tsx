import { useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import {
  ShieldCheck,
  ClipboardList,
  PenTool,
  Lock,
  KeyRound,
  Timer,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeSwitch } from '@/components/theme-switch'
import { useAuthRoleStore } from '@/features/giao-ban/stores/use-auth-role-store'
import {
  formatRemainingTime,
  runBeforeAutoLockHooks,
  useLeaderIdleLock,
} from '@/features/giao-ban/hooks/use-leader-idle-lock'
import { LeaderUnlockDialog } from '@/features/giao-ban/components/leader-unlock-dialog'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export function ExecutiveHeader() {
  const { isLeaderUnlocked, lockLeader } = useAuthRoleStore()
  const { remainingMs, isWarning } = useLeaderIdleLock()
  const [isUnlockDialogOpen, setIsUnlockDialogOpen] = useState(false)

  const pathname = useRouterState({
    select: (s) => s.location.pathname,
  })

  const isGiaoBanActive = pathname === '/giao-ban' || pathname.startsWith('/giao-ban/edit') || pathname.startsWith('/giao-ban/print')
  const isSettingsActive = pathname === '/giao-ban/settings'

  const handleLockLeader = () => {
    runBeforeAutoLockHooks()
    lockLeader()
    toast.info('Đã khóa quyền Lãnh đạo. Hệ thống trở về Chế độ Nhân viên.')
  }

  return (
    <header className='sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90 shadow-xs'>
      <div className='max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4'>
        {/* Left: Hospital Department Branding */}
        <Link to='/giao-ban' className='flex items-center gap-2.5 sm:gap-3 group min-w-0'>
          <div className='w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-center shadow-md shadow-emerald-600/20 group-hover:scale-105 transition-transform shrink-0'>
            <ShieldCheck className='w-4 h-4 sm:w-4.5 sm:h-4.5' />
          </div>
          <div className='flex flex-col min-w-0'>
            <span className='text-xs sm:text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate'>
              KHOA KIỂM SOÁT NHIỄM KHUẨN
            </span>
            {isLeaderUnlocked && (
              <span className='text-[10px] text-slate-500 font-medium truncate'>
                Quyền Quản Trị • Lãnh Đạo Khoa
              </span>
            )}
          </div>
        </Link>

        {/* Center: Nav Items */}
        {isLeaderUnlocked && (
          <nav className='hidden md:flex items-center gap-1.5 bg-slate-100/80 dark:bg-slate-900/80 p-1 rounded-xl border border-slate-200/60 dark:border-slate-800/60'>
            <Link
              to='/giao-ban'
              className={cn(
                'px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5',
                isGiaoBanActive
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              )}
            >
              <ClipboardList className='w-3.5 h-3.5' />
              <span>Sổ Giao Ban</span>
            </Link>
            <Link
              to='/giao-ban/settings'
              className={cn(
                'px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5',
                isSettingsActive
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              )}
            >
              <PenTool className='w-3.5 h-3.5' />
              <span>Cài Đặt Chữ Ký</span>
            </Link>
          </nav>
        )}

        {/* Right: Actions */}
        <div className='flex items-center gap-1.5 sm:gap-3 shrink-0'>
          {isLeaderUnlocked ? (
            <div className='flex items-center gap-1.5'>
              {remainingMs > 0 && (
                <span
                  className={cn(
                    'hidden sm:inline-flex items-center gap-1 h-9 px-2.5 rounded-xl border text-[11px] font-semibold tabular-nums',
                    isWarning
                      ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300 animate-pulse'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  )}
                  title='Quyền Lãnh đạo sẽ tự khóa khi không thao tác hết thời gian này'
                >
                  <Timer className='w-3.5 h-3.5 shrink-0' />
                  <span>{formatRemainingTime(remainingMs)}</span>
                </span>
              )}
              <Button
                variant='outline'
                size='sm'
                onClick={handleLockLeader}
                className='h-9 px-2.5 sm:px-3 text-xs border-amber-300 bg-amber-50/70 hover:bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300 rounded-xl gap-1.5 font-semibold'
                title='Khóa quyền Lãnh đạo và trở về Chế độ Nhân viên'
              >
                <Lock className='w-3.5 h-3.5 text-amber-600 shrink-0' />
                <span className='sm:hidden'>
                  Khóa {remainingMs > 0 ? `(${formatRemainingTime(remainingMs)})` : ''}
                </span>
                <span className='hidden sm:inline'>Khóa Lãnh Đạo</span>
              </Button>
            </div>
          ) : (
            <Button
              size='sm'
              onClick={() => setIsUnlockDialogOpen(true)}
              className='h-9 px-2.5 sm:px-3 text-xs bg-teal-700 hover:bg-teal-800 text-white rounded-xl gap-1.5 font-semibold shadow-xs'
              title='Dành cho người chủ trì/lãnh đạo mở khóa sổ giao ban'
            >
              <KeyRound className='w-3.5 h-3.5 shrink-0' />
              <span className='sm:hidden'>Mở khóa</span>
              <span className='hidden sm:inline'>Mở Khóa Lãnh Đạo</span>
            </Button>
          )}

          <div className='h-5 w-px bg-slate-200 dark:bg-slate-800' />

          <ThemeSwitch />
        </div>
      </div>

      <LeaderUnlockDialog
        open={isUnlockDialogOpen}
        onOpenChange={setIsUnlockDialogOpen}
      />
    </header>
  )
}
