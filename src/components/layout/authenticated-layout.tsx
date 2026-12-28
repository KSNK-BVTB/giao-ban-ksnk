import { useEffect, useState } from 'react'
import { Outlet } from '@tanstack/react-router'
import { CloudOff, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ExecutiveHeader } from '@/components/layout/executive-header'
import { useGiaoBanStore } from '@/features/giao-ban/stores/use-giao-ban-store'
import { isSupabaseConfigured, subscribeSessionsRealtime } from '@/lib/supabase'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const fetchSessions = useGiaoBanStore((s) => s.fetchSessions)
  const fetchTrash = useGiaoBanStore((s) => s.fetchTrash)
  const syncPresetSignatures = useGiaoBanStore((s) => s.syncPresetSignatures)
  const flushPendingSync = useGiaoBanStore((s) => s.flushPendingSync)
  const pendingCount = useGiaoBanStore(
    (s) => s.pendingSyncIds.length + s.pendingDeleteIds.length
  )
  const lastSyncError = useGiaoBanStore((s) => s.lastSyncError)
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  )
  const [isRetrying, setIsRetrying] = useState(false)

  useEffect(() => {
    void fetchSessions()
    void fetchTrash()
    void syncPresetSignatures()
    const unsubscribe = subscribeSessionsRealtime(() => {
      void fetchSessions()
    })
    return unsubscribe
  }, [fetchSessions, fetchTrash, syncPresetSignatures])

  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true)
      const state = useGiaoBanStore.getState()
      const totalPending = state.pendingSyncIds.length + state.pendingDeleteIds.length
      if (isSupabaseConfigured && totalPending > 0) {
        const { syncedCount, failedCount } = await flushPendingSync()
        if (syncedCount > 0 && failedCount === 0) {
          toast.success(`Đã tự động đồng bộ ${syncedCount} thay đổi lên máy chủ!`)
        } else if (failedCount > 0) {
          toast.warning(
            `Vẫn còn ${failedCount} thay đổi chưa đồng bộ được. Vui lòng bấm "Đồng bộ lại".`
          )
        }
      }
      void fetchSessions()
    }

    const handleOffline = () => {
      setIsOnline(false)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [fetchSessions, flushPendingSync])

  const handleManualRetry = async () => {
    if (isRetrying) return
    setIsRetrying(true)
    try {
      const { syncedCount, failedCount } = await flushPendingSync()
      if (syncedCount > 0 && failedCount === 0) {
        toast.success(`Đã đồng bộ thành công ${syncedCount} thay đổi!`)
      } else if (failedCount > 0) {
        const errMsg = useGiaoBanStore.getState().lastSyncError
        toast.error(
          errMsg
            ? `Chưa đồng bộ được: ${errMsg}`
            : `Còn ${failedCount} thay đổi chưa đồng bộ được. Vui lòng kiểm tra kết nối mạng.`
        )
      } else {
        await fetchSessions()
        toast.info('Dữ liệu đã ở trạng thái mới nhất.')
      }
    } finally {
      setIsRetrying(false)
    }
  }

  const showSyncBanner = isSupabaseConfigured && (!isOnline || pendingCount > 0)

  return (
    <div className='min-h-screen bg-slate-50/70 dark:bg-slate-950 flex flex-col text-slate-900 dark:text-slate-100 antialiased selection:bg-emerald-500/20'>
      <ExecutiveHeader />
      {showSyncBanner && (
        <div className='border-b border-amber-200 bg-amber-50/95 dark:border-amber-900/60 dark:bg-amber-950/50'>
          <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200'>
            <div className='flex items-center gap-2'>
              <CloudOff className='w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0' />
              <span>
                {!isOnline
                  ? 'Đang mất kết nối mạng. Mọi thay đổi sẽ được lưu tạm trên máy và tự đồng bộ khi có mạng.'
                  : lastSyncError
                    ? `Còn ${pendingCount} thay đổi chưa đồng bộ được: ${lastSyncError}`
                    : `Còn ${pendingCount} thay đổi lưu tạm trên máy chưa đồng bộ được lên máy chủ.`}
              </span>
            </div>
            {isOnline && (
              <Button
                type='button'
                variant='outline'
                size='sm'
                disabled={isRetrying}
                onClick={() => void handleManualRetry()}
                className='h-7 text-xs border-amber-300 bg-white hover:bg-amber-100 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200 gap-1.5'
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
                <span>{isRetrying ? 'Đang đồng bộ...' : 'Đồng bộ lại'}</span>
              </Button>
            )}
          </div>
        </div>
      )}
      <main className='flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8'>
        {children ?? <Outlet />}
      </main>
    </div>
  )
}
