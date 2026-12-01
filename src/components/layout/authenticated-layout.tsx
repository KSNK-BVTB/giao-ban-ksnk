import { useEffect } from 'react'
import { Outlet } from '@tanstack/react-router'
import { ExecutiveHeader } from '@/components/layout/executive-header'
import { useGiaoBanStore } from '@/features/giao-ban/stores/use-giao-ban-store'
import { subscribeSessionsRealtime } from '@/lib/supabase'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const fetchSessions = useGiaoBanStore((s) => s.fetchSessions)

  useEffect(() => {
    void fetchSessions()
    const unsubscribe = subscribeSessionsRealtime(() => {
      void fetchSessions()
    })
    return unsubscribe
  }, [fetchSessions])

  return (
    <div className='min-h-screen bg-slate-50/70 dark:bg-slate-950 flex flex-col text-slate-900 dark:text-slate-100 antialiased selection:bg-emerald-500/20'>
      <ExecutiveHeader />
      <main className='flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8'>
        {children ?? <Outlet />}
      </main>
    </div>
  )
}
