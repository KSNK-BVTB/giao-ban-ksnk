import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ShieldCheck,
  Sparkles,
  Plus,
  ArrowRight,
  Clock,
  KeyRound,
  Info,
  Calendar,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { useGiaoBanStore } from '../stores/use-giao-ban-store'
import { GiaoBanKSNK, GiaoBanNhaSach, isKSNKSession, isNhaSachSession } from '../types'
import { LeaderUnlockDialog } from './leader-unlock-dialog'

function formatDateVN(dateStr: string): string {
  if (!dateStr) return ''
  const parts = dateStr.split('T')[0].split('-')
  if (parts.length === 3) {
    const [y, m, d] = parts
    return `${d}/${m}/${y}`
  }
  return dateStr
}

export function StaffEntryPortal() {
  const { sessions } = useGiaoBanStore()
  const [isUnlockOpen, setIsUnlockOpen] = useState(false)

  // Lấy phiên nháp gần nhất của KSNK (chưa ký duyệt)
  const draftKSNK = sessions.find(
    (s): s is GiaoBanKSNK => isKSNKSession(s) && s.status !== 'approved'
  )

  // Lấy phiên nháp gần nhất của Nhà Sạch (chưa ký duyệt)
  const draftNhaSach = sessions.find(
    (s): s is GiaoBanNhaSach => isNhaSachSession(s) && s.status !== 'approved'
  )

  return (
    <div className='max-w-4xl mx-auto space-y-8 py-4'>
      {/* Banner Cổng Nhập Liệu */}
      <div className='relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-700 via-emerald-700 to-teal-800 p-6 sm:p-8 text-white shadow-sm'>
        <div className='relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
          <div className='space-y-2'>
            <div className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold text-emerald-100 border border-white/20'>
              <ShieldCheck className='w-3.5 h-3.5' />
              <span>Chế độ Nhập liệu • Các Tổ Chuyên Môn</span>
            </div>
            <h1 className='text-xl sm:text-2xl font-bold tracking-tight'>
              Cổng Chuẩn Bị Số Liệu Giao Ban
            </h1>
            <p className='text-xs sm:text-sm text-emerald-100/90 max-w-xl'>
              Dành cho các Tổ trưởng (Giám sát, Khử khuẩn, Đồ vải, Chất thải, Nhà sạch) vào điền số liệu của tổ mình và bấm "Lưu nháp" trước giờ họp.
            </p>
          </div>

          <Button
            type='button'
            onClick={() => setIsUnlockOpen(true)}
            variant='secondary'
            className='h-10 px-4 rounded-xl font-bold bg-white/90 hover:bg-white text-teal-900 shadow-sm shrink-0 gap-2 text-xs'
          >
            <KeyRound className='w-4 h-4 text-teal-700' />
            <span>Mở Khóa Lãnh Đạo</span>
          </Button>
        </div>
      </div>

      {/* 2 Khối chính: Giao Ban Khoa KSNK & Giao Ban Tổ Nhà Sạch */}
      <div className='grid gap-6 md:grid-cols-2'>
        {/* Card 1: Giao Ban Khoa KSNK */}
        <Card className='border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors'>
          <CardHeader className='pb-4'>
            <div className='flex items-center justify-between'>
              <div className='w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 flex items-center justify-center text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'>
                <ShieldCheck className='w-5 h-5' />
              </div>
              <span className='px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60'>
                Hàng Tuần
              </span>
            </div>
            <CardTitle className='text-base font-bold text-slate-900 dark:text-white pt-2'>
              Giao Ban Khoa KSNK
            </CardTitle>
            <CardDescription className='text-xs'>
              Nhập chỉ số VST, buồng bệnh, khử khuẩn, đồ vải, rác thải & sự cố nhà vệ sinh.
            </CardDescription>
          </CardHeader>

          <CardContent className='pt-0 space-y-4'>
            {draftKSNK ? (
              <div className='rounded-xl border border-amber-200/80 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-950/20 p-4 space-y-3'>
                <div className='flex items-center justify-between text-xs'>
                  <span className='font-semibold text-amber-900 dark:text-amber-300 flex items-center gap-1.5'>
                    <Clock className='w-3.5 h-3.5 text-amber-600' /> Phiên đang mở nhập liệu:
                  </span>
                  <span className='px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'>
                    Bản nháp
                  </span>
                </div>
                <div className='flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100'>
                  <Calendar className='w-4 h-4 text-emerald-600' />
                  <span>Tuần {draftKSNK.weekNumber} • Ngày {formatDateVN(draftKSNK.meetingDate)}</span>
                </div>
                <Button asChild className='w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-9 shadow-xs'>
                  <Link to='/giao-ban/$id' params={{ id: draftKSNK.id }}>
                    <span>Vào điền / sửa số liệu tổ</span>
                    <ArrowRight className='w-3.5 h-3.5 ml-1.5' />
                  </Link>
                </Button>
              </div>
            ) : (
              <div className='rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-4 text-center space-y-3'>
                <div className='text-xs text-slate-500'>
                  Chưa có phiên bản nháp tuần này. Bạn có thể khởi tạo phiên mới để các tổ cùng nhập.
                </div>
                <Button asChild variant='outline' className='w-full font-semibold text-xs h-9 border-emerald-300 text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300'>
                  <Link to='/giao-ban/new' search={{ type: 'ksnk' }}>
                    <Plus className='w-3.5 h-3.5 mr-1.5' />
                    <span>Tạo biên bản tuần mới</span>
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card 2: Giao Ban Tổ Nhà Sạch */}
        <Card className='border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-sky-300 dark:hover:border-sky-700 transition-colors'>
          <CardHeader className='pb-4'>
            <div className='flex items-center justify-between'>
              <div className='w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950 flex items-center justify-center text-sky-700 dark:text-sky-400 border border-sky-200 dark:border-sky-800'>
                <Sparkles className='w-5 h-5' />
              </div>
              <span className='px-2.5 py-1 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200/60'>
                Hàng Tháng
              </span>
            </div>
            <CardTitle className='text-base font-bold text-slate-900 dark:text-white pt-2'>
              Giao Ban Tổ Nhà Sạch
            </CardTitle>
            <CardDescription className='text-xs'>
              Nhập quân số, danh sách nhân viên vi phạm / xếp loại B và các vấn đề phát sinh.
            </CardDescription>
          </CardHeader>

          <CardContent className='pt-0 space-y-4'>
            {draftNhaSach ? (
              <div className='rounded-xl border border-sky-200/80 bg-sky-50/50 dark:border-sky-900/40 dark:bg-sky-950/20 p-4 space-y-3'>
                <div className='flex items-center justify-between text-xs'>
                  <span className='font-semibold text-sky-900 dark:text-sky-300 flex items-center gap-1.5'>
                    <Clock className='w-3.5 h-3.5 text-sky-600' /> Phiên đang mở nhập liệu:
                  </span>
                  <span className='px-2 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200'>
                    Bản nháp
                  </span>
                </div>
                <div className='flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100'>
                  <Calendar className='w-4 h-4 text-sky-600' />
                  <span>Biên bản Tháng {draftNhaSach.month}/{draftNhaSach.year}</span>
                </div>
                <Button asChild className='w-full bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs h-9 shadow-xs'>
                  <Link to='/giao-ban/$id' params={{ id: draftNhaSach.id }}>
                    <span>Vào điền / sửa số liệu nhà sạch</span>
                    <ArrowRight className='w-3.5 h-3.5 ml-1.5' />
                  </Link>
                </Button>
              </div>
            ) : (
              <div className='rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-4 text-center space-y-3'>
                <div className='text-xs text-slate-500'>
                  Chưa có phiên bản nháp tháng này. Bạn có thể khởi tạo phiên mới để nhập xếp loại.
                </div>
                <Button asChild variant='outline' className='w-full font-semibold text-xs h-9 border-sky-300 text-sky-800 hover:bg-sky-50 dark:border-sky-800 dark:text-sky-300'>
                  <Link to='/giao-ban/new' search={{ type: 'nha_sach' }}>
                    <Plus className='w-3.5 h-3.5 mr-1.5' />
                    <span>Tạo biên bản tháng mới</span>
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Thông tin quy chế nội bộ */}
      <div className='rounded-2xl border border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/40 p-4 sm:p-5 flex items-start gap-3.5'>
        <div className='w-8 h-8 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 flex items-center justify-center shrink-0 mt-0.5'>
          <Info className='w-4 h-4' />
        </div>
        <div className='space-y-1 text-xs text-slate-600 dark:text-slate-300'>
          <div className='font-bold text-slate-900 dark:text-white'>
            Lưu ý phân quyền & bảo mật số liệu
          </div>
          <p className='leading-relaxed'>
            • Các Tổ trưởng sau khi nhập xong số liệu vui lòng bấm <b>"Lưu nháp"</b>.
            <br />
            • Kho lưu trữ các tuần trước, tính năng Xuất file Word và Ký duyệt được bảo vệ bởi <b>Mã PIN của Lãnh đạo</b> để phục vụ phiên họp giao ban chính thức.
          </p>
        </div>
      </div>

      <LeaderUnlockDialog open={isUnlockOpen} onOpenChange={setIsUnlockOpen} />
    </div>
  )
}
