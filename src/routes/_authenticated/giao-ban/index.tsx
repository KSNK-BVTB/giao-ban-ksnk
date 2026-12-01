import { useState, useMemo } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  Search,
  Filter,
  ShieldCheck,
  Sparkles,
  RotateCcw,
  Plus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useGiaoBanStore } from '@/features/giao-ban/stores/use-giao-ban-store'
import { useAuthRoleStore } from '@/features/giao-ban/stores/use-auth-role-store'
import { GiaoBanSession, isKSNKSession, isNhaSachSession, GiaoBanKSNK, GiaoBanNhaSach } from '@/features/giao-ban/types'
import { GiaoBanMetrics } from '@/features/giao-ban/components/giao-ban-metrics'
import { GiaoBanTableKSNK } from '@/features/giao-ban/components/giao-ban-table-ksnk'
import { GiaoBanTableNhaSach } from '@/features/giao-ban/components/giao-ban-table-nha-sach'
import { StaffEntryPortal } from '@/features/giao-ban/components/staff-entry-portal'
import { DeleteSessionDialog } from '@/features/giao-ban/components/delete-session-dialog'
import { exportGiaoBanKSNKToWord, exportGiaoBanNhaSachToWord } from '@/features/giao-ban/utils/export-word'
import { toast } from 'sonner'

export const Route = createFileRoute('/_authenticated/giao-ban/')({
  component: GiaoBanListPage,
})

function GiaoBanListPage() {
  const { sessions } = useGiaoBanStore()
  const { isLeaderUnlocked } = useAuthRoleStore()

  // Tab & Filters state
  const [activeTab, setActiveTab] = useState<'ksnk' | 'nha_sach'>('ksnk')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'pending_approval'>('all')
  const [yearFilter, setYearFilter] = useState<'all' | '2026' | '2025'>('all')

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = useState<GiaoBanSession | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

  // Filtered lists
  const filteredKSNKSessions = useMemo(() => {
    return sessions.filter((s): s is GiaoBanKSNK => {
      if (!isKSNKSession(s)) return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchHost = s.hostName.toLowerCase().includes(q)
        const matchDate = s.meetingDate.includes(q) || s.meetingDate.split('-').reverse().join('/').includes(q)
        const matchIssues =
          s.nhanXet?.toLowerCase().includes(q) ||
          s.issues?.toLowerCase().includes(q)
        if (!matchHost && !matchDate && !matchIssues) return false
      }

      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      if (yearFilter !== 'all' && s.year.toString() !== yearFilter) return false

      return true
    })
  }, [sessions, searchQuery, statusFilter, yearFilter])

  const filteredNhaSachSessions = useMemo(() => {
    return sessions.filter((s): s is GiaoBanNhaSach => {
      if (!isNhaSachSession(s)) return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchHost = s.hostName.toLowerCase().includes(q)
        const matchDate = s.meetingDate.includes(q) || s.meetingDate.split('-').reverse().join('/').includes(q)
        const matchMonth = `tháng ${s.month}`.includes(q)
        const matchIssues =
          s.nhanXet?.toLowerCase().includes(q) ||
          s.issues?.toLowerCase().includes(q)
        if (!matchHost && !matchDate && !matchMonth && !matchIssues) return false
      }

      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      if (yearFilter !== 'all' && s.year.toString() !== yearFilter) return false

      return true
    })
  }, [sessions, searchQuery, statusFilter, yearFilter])

  const handleDeleteRequest = (session: GiaoBanSession) => {
    setDeleteTarget(session)
    setIsDeleteDialogOpen(true)
  }

  const handleExportWordKSNK = (session: GiaoBanKSNK) => {
    exportGiaoBanKSNKToWord(session)
    toast.success(`Đã xuất file Word biên bản giao ban (${session.meetingDate})!`)
  }

  const handleExportWordNhaSach = (session: GiaoBanNhaSach) => {
    exportGiaoBanNhaSachToWord(session)
    toast.success(`Đã xuất file Word giao ban Nhà Sạch (Tháng ${session.month}/${session.year})!`)
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setStatusFilter('all')
    setYearFilter('all')
  }

  const isFiltered = searchQuery !== '' || statusFilter !== 'all' || yearFilter !== 'all'

  // Khi chưa mở khóa Lãnh đạo -> Hiển thị Cổng nhập liệu dành riêng cho Nhân viên/Tổ chuyên môn
  if (!isLeaderUnlocked) {
    return <StaffEntryPortal />
  }

  return (
    <div className='space-y-8'>
      {/* Executive Hero Banner */}
      <div className='relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-700 via-emerald-700 to-teal-800 p-5 sm:p-6 text-white shadow-sm'>
        <div className='relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
          <div className='flex items-center gap-3'>
            <div className='w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center text-white border border-white/20'>
              <ShieldCheck className='w-5 h-5' />
            </div>
            <div>
              <h1 className='text-lg sm:text-xl font-bold tracking-tight'>
                Sổ Giao Ban Khoa KSNK
              </h1>
            </div>
          </div>

          <div className='flex items-center gap-3 shrink-0'>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className='h-11 px-5 rounded-xl font-bold bg-white hover:bg-slate-50 text-teal-900 shadow-sm transition-all gap-2 text-sm'>
                  <Plus className='w-4 h-4' />
                  <span>Tạo Phiên Mới</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-60 rounded-xl p-1.5'>
                <DropdownMenuItem asChild>
                  <Link to='/giao-ban/new' search={{ type: 'ksnk' }} className='cursor-pointer py-2 px-3 rounded-lg flex items-center gap-2'>
                    <ShieldCheck className='w-4 h-4 text-emerald-600' />
                    <div>
                      <div className='text-xs font-bold text-slate-900 dark:text-slate-100'>Giao ban Khoa KSNK</div>
                      <div className='text-[10px] text-slate-500'>Định kỳ hàng tuần</div>
                    </div>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to='/giao-ban/new' search={{ type: 'nha_sach' }} className='cursor-pointer py-2 px-3 rounded-lg flex items-center gap-2'>
                    <Sparkles className='w-4 h-4 text-sky-600' />
                    <div>
                      <div className='text-xs font-bold text-slate-900 dark:text-slate-100'>Giao ban Tổ Nhà Sạch</div>
                      <div className='text-[10px] text-slate-500'>Xếp loại thi đua hàng tháng</div>
                    </div>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* 4 Bold Color Bento Metrics Cards */}
      <GiaoBanMetrics sessions={sessions} />

      {/* Tabs Switcher and Filter Bar */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as 'ksnk' | 'nha_sach')}
        className='space-y-5'
      >
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <TabsList className='bg-slate-100/90 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 w-full sm:w-auto'>
            <TabsTrigger
              value='ksnk'
              className='gap-2 text-xs sm:text-sm font-bold py-2 px-4 rounded-xl data-[state=active]:bg-white data-[state=active]:text-emerald-700 data-[state=active]:shadow-sm dark:data-[state=active]:bg-slate-800 dark:data-[state=active]:text-emerald-400'
            >
              <ShieldCheck className='w-4 h-4 text-emerald-600' />
              <span>Khoa KSNK ({filteredKSNKSessions.length})</span>
            </TabsTrigger>
            <TabsTrigger
              value='nha_sach'
              className='gap-2 text-xs sm:text-sm font-bold py-2 px-4 rounded-xl data-[state=active]:bg-white data-[state=active]:text-sky-700 data-[state=active]:shadow-sm dark:data-[state=active]:bg-slate-800 dark:data-[state=active]:text-sky-400'
            >
              <Sparkles className='w-4 h-4 text-sky-600' />
              <span>Tổ Nhà Sạch ({filteredNhaSachSessions.length})</span>
            </TabsTrigger>
          </TabsList>

          {/* Search & Filters */}
          <div className='flex flex-wrap items-center gap-2.5'>
            <div className='relative flex-1 sm:w-64'>
              <Search className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400' />
              <Input
                placeholder='Tìm ngày họp, người chủ trì...'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className='h-10 pl-9 text-xs rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              />
            </div>

            {/* Trạng thái */}
            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
            >
              <SelectTrigger className='h-10 w-[135px] text-xs rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'>
                <Filter className='mr-1.5 w-3.5 h-3.5 text-slate-400' />
                <SelectValue placeholder='Trạng thái' />
              </SelectTrigger>
              <SelectContent className='rounded-xl'>
                <SelectItem value='all'>Tất cả trạng thái</SelectItem>
                <SelectItem value='approved'>Đã ký duyệt</SelectItem>
                <SelectItem value='pending_approval'>Chờ duyệt</SelectItem>
              </SelectContent>
            </Select>

            {/* Năm */}
            <Select
              value={yearFilter}
              onValueChange={(v) => setYearFilter(v as typeof yearFilter)}
            >
              <SelectTrigger className='h-10 w-[105px] text-xs rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'>
                <SelectValue placeholder='Năm' />
              </SelectTrigger>
              <SelectContent className='rounded-xl'>
                <SelectItem value='all'>Tất cả</SelectItem>
                <SelectItem value='2026'>2026</SelectItem>
                <SelectItem value='2025'>2025</SelectItem>
              </SelectContent>
            </Select>

            {isFiltered && (
              <Button
                variant='ghost'
                size='icon'
                onClick={handleResetFilters}
                className='h-10 w-10 text-slate-500 hover:text-slate-900 rounded-xl'
                title='Đặt lại bộ lọc'
              >
                <RotateCcw className='w-4 h-4' />
              </Button>
            )}
          </div>
        </div>

        {/* Tab 1: KSNK */}
        <TabsContent value='ksnk' className='mt-0'>
          <GiaoBanTableKSNK
            sessions={filteredKSNKSessions}
            onDelete={handleDeleteRequest}
            onExportWord={handleExportWordKSNK}
          />
        </TabsContent>

        {/* Tab 2: Tổ Nhà Sạch */}
        <TabsContent value='nha_sach' className='mt-0'>
          <GiaoBanTableNhaSach
            sessions={filteredNhaSachSessions}
            onDelete={handleDeleteRequest}
            onExportWord={handleExportWordNhaSach}
          />
        </TabsContent>
      </Tabs>

      {/* Delete Confirmation Dialog */}
      <DeleteSessionDialog
        session={deleteTarget}
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      />
    </div>
  )
}
