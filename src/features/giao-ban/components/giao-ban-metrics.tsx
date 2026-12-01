import {
  ClipboardList,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Clock,
} from 'lucide-react'
import { GiaoBanSession } from '../types'

interface GiaoBanMetricsProps {
  sessions: GiaoBanSession[]
}

export function GiaoBanMetrics({ sessions }: GiaoBanMetricsProps) {
  const total = sessions.length
  const ksnkCount = sessions.filter((s) => s.type === 'ksnk').length
  const nhaSachCount = sessions.filter((s) => s.type === 'nha_sach').length
  const approvedCount = sessions.filter((s) => s.status === 'approved').length
  const pendingCount = sessions.filter((s) => s.status !== 'approved').length

  return (
    <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
      {/* 1. Tổng số biên bản (Sáng sủa, Xanh dương Y tế) */}
      <div className='rounded-2xl p-5 bg-gradient-to-br from-blue-50/80 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 border border-blue-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4 hover:shadow-sm transition-all'>
        <div className='flex items-center justify-between'>
          <span className='text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider'>
            Tổng số biên bản
          </span>
          <div className='w-9 h-9 rounded-xl bg-blue-100/80 text-blue-700 dark:bg-blue-950 dark:text-blue-400 flex items-center justify-center border border-blue-200 dark:border-blue-900'>
            <ClipboardList className='w-4 h-4' />
          </div>
        </div>
        <div>
          <div className='text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight'>
            {total}
          </div>
          <p className='text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium'>
            Biên bản đã lưu trữ
          </p>
        </div>
      </div>

      {/* 2. Khoa KSNK (Xanh ngọc / Emerald Y tế) */}
      <div className='rounded-2xl p-5 bg-gradient-to-br from-emerald-50/80 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 border border-emerald-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4 hover:shadow-sm transition-all'>
        <div className='flex items-center justify-between'>
          <span className='text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider'>
            Giao ban Khoa KSNK
          </span>
          <div className='w-9 h-9 rounded-xl bg-emerald-100/80 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-900'>
            <ShieldCheck className='w-4 h-4' />
          </div>
        </div>
        <div>
          <div className='text-3xl sm:text-4xl font-black text-emerald-800 dark:text-emerald-400 tracking-tight'>
            {ksnkCount}
          </div>
          <p className='text-xs text-emerald-700/80 dark:text-emerald-400/80 mt-1 font-medium'>
            Phiên họp hàng tuần
          </p>
        </div>
      </div>

      {/* 3. Tổ Nhà Sạch (Tím xanh / Violet) */}
      <div className='rounded-2xl p-5 bg-gradient-to-br from-violet-50/80 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 border border-violet-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4 hover:shadow-sm transition-all'>
        <div className='flex items-center justify-between'>
          <span className='text-xs font-bold text-violet-800 dark:text-violet-300 uppercase tracking-wider'>
            Tổ Nhà Sạch
          </span>
          <div className='w-9 h-9 rounded-xl bg-violet-100/80 text-violet-700 dark:bg-violet-950 dark:text-violet-400 flex items-center justify-center border border-violet-200 dark:border-violet-900'>
            <Sparkles className='w-4 h-4' />
          </div>
        </div>
        <div>
          <div className='text-3xl sm:text-4xl font-black text-violet-800 dark:text-violet-400 tracking-tight'>
            {nhaSachCount}
          </div>
          <p className='text-xs text-violet-700/80 dark:text-violet-400/80 mt-1 font-medium'>
            Kỳ xếp loại hàng tháng
          </p>
        </div>
      </div>

      {/* 4. Tình trạng ký duyệt (Hổ phách / Amber) */}
      <div className='rounded-2xl p-5 bg-gradient-to-br from-amber-50/80 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 border border-amber-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4 hover:shadow-sm transition-all'>
        <div className='flex items-center justify-between'>
          <span className='text-xs font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider'>
            Tình trạng ký duyệt
          </span>
          <div className='w-9 h-9 rounded-xl bg-amber-100/80 text-amber-700 dark:bg-amber-950 dark:text-amber-400 flex items-center justify-center border border-amber-200 dark:border-amber-900'>
            <CheckCircle2 className='w-4 h-4' />
          </div>
        </div>
        <div>
          <div className='flex items-baseline gap-2'>
            <span className='text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight'>
              {approvedCount}
            </span>
            <span className='text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'>
              đã ký
            </span>
          </div>
          <div className='flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400 mt-1.5 font-medium'>
            <Clock className='w-3.5 h-3.5' />
            <span>{pendingCount} phiên chờ duyệt</span>
          </div>
        </div>
      </div>
    </div>
  )
}
