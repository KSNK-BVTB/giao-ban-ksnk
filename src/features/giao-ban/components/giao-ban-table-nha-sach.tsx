import { Link } from '@tanstack/react-router'
import {
  Eye,
  FileDown,
  Trash2,
  CheckCircle2,
  Clock,
  MoreHorizontal,
  Calendar,
  UserCheck,
} from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { GiaoBanNhaSach } from '../types'

interface GiaoBanTableNhaSachProps {
  sessions: GiaoBanNhaSach[]
  onDelete: (session: GiaoBanNhaSach) => void
  onExportWord: (session: GiaoBanNhaSach) => void
}

function formatDateVN(dateStr: string): string {
  if (!dateStr) return ''
  const parts = dateStr.split('T')[0].split('-')
  if (parts.length === 3) {
    const [y, m, d] = parts
    return `${d}/${m}/${y}`
  }
  return dateStr
}

export function GiaoBanTableNhaSach({
  sessions,
  onDelete,
  onExportWord,
}: GiaoBanTableNhaSachProps) {
  if (sessions.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center p-12 text-center border rounded-2xl border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50'>
        <Calendar className='h-8 w-8 text-slate-400 mb-2 stroke-[1.5]' />
        <h3 className='text-sm font-semibold text-slate-900 dark:text-white'>
          Chưa có phiên giao ban Tổ Nhà Sạch nào
        </h3>
        <p className='text-xs text-slate-500 mt-1 max-w-sm'>
          Bấm nút "Tạo phiên mới" để bắt đầu ghi chép biên bản xếp loại hàng tháng.
        </p>
      </div>
    )
  }

  return (
    <div className='rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 overflow-hidden'>
      <Table>
        <TableHeader className='bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800'>
          <TableRow>
            <TableHead className='font-bold text-xs text-slate-700 dark:text-slate-300 py-3.5 pl-5'>
              Thời Gian Họp
            </TableHead>
            <TableHead className='font-bold text-xs text-slate-700 dark:text-slate-300'>
              Kỳ Xếp Loại
            </TableHead>
            <TableHead className='font-bold text-xs text-slate-700 dark:text-slate-300'>
              Người Chủ Trì
            </TableHead>
            <TableHead className='font-bold text-xs text-slate-700 dark:text-slate-300 text-center'>
              Sĩ Số
            </TableHead>
            <TableHead className='font-bold text-xs text-slate-700 dark:text-slate-300'>
              Trạng Thái Ký Duyệt
            </TableHead>
            <TableHead className='w-[120px] text-right font-bold text-xs text-slate-700 dark:text-slate-300 pr-5'>
              Thao Tác
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sessions.map((session) => {
            return (
              <TableRow
                key={session.id}
                className='hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors'
              >
                {/* 1. Thời gian họp (Định dạng dd/mm/yyyy, click mở biên bản) */}
                <TableCell className='py-3.5 pl-5'>
                  <Link
                    to='/giao-ban/$id'
                    params={{ id: session.id }}
                    className='group inline-flex items-center gap-2 font-bold text-sm text-sky-800 hover:text-sky-950 dark:text-sky-400 dark:hover:text-sky-300'
                  >
                    <div className='w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950 flex items-center justify-center text-sky-700 dark:text-sky-400 border border-sky-200 dark:border-sky-800 group-hover:bg-sky-100 transition-colors'>
                      <Calendar className='w-3.5 h-3.5' />
                    </div>
                    <span>{formatDateVN(session.meetingDate)}</span>
                  </Link>
                </TableCell>

                {/* 2. Kỳ xếp loại tháng */}
                <TableCell>
                  <Badge variant='outline' className='text-xs font-semibold py-0.5 px-2 bg-slate-50 dark:bg-slate-800 border-slate-300 text-slate-800 dark:text-slate-200'>
                    Tháng {session.month} / {session.year}
                  </Badge>
                </TableCell>

                {/* 3. Người chủ trì (Chỉ hiển thị tên lãnh đạo, không có thư ký) */}
                <TableCell>
                  <div className='flex items-center gap-2'>
                    <div className='w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300'>
                      <UserCheck className='w-3.5 h-3.5' />
                    </div>
                    <span className='text-xs font-semibold text-slate-900 dark:text-slate-100'>
                      {session.hostName}
                    </span>
                  </div>
                </TableCell>

                {/* 4. Sĩ số (Có mặt / Vắng) */}
                <TableCell className='text-center'>
                  <div className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-xs font-medium'>
                    <span className='text-emerald-700 dark:text-emerald-400 font-bold'>
                      {session.attendeesCount}
                    </span>
                    <span className='text-slate-400 font-light'>/</span>
                    <span
                      className={`font-bold ${
                        session.absentCount > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {session.absentCount}
                    </span>
                    <span className='text-[10px] text-slate-400 ml-1'>
                      (có/vắng)
                    </span>
                  </div>
                </TableCell>

                {/* 5. Trạng thái ký duyệt */}
                <TableCell>
                  {session.status === 'approved' ? (
                    <div className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-xs font-semibold border border-emerald-200 dark:border-emerald-800'>
                      <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' />
                      <span>Đã ký duyệt</span>
                    </div>
                  ) : (
                    <div className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-xs font-semibold border border-amber-200 dark:border-amber-800'>
                      <Clock className='h-3.5 w-3.5 text-amber-600' />
                      <span>Chờ ký duyệt</span>
                    </div>
                  )}
                </TableCell>

                {/* 6. Thao tác */}
                <TableCell className='text-right pr-5'>
                  <div className='flex items-center justify-end gap-1'>
                    <Button
                      asChild
                      variant='ghost'
                      size='sm'
                      className='h-8 px-2.5 text-xs font-medium text-sky-800 hover:text-sky-900 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/50'
                      title='Xem & Nhập liệu'
                    >
                      <Link to='/giao-ban/$id' params={{ id: session.id }}>
                        <Eye className='h-3.5 w-3.5 mr-1' />
                        <span>Xem</span>
                      </Link>
                    </Button>

                    <Button
                      variant='ghost'
                      size='icon'
                      onClick={() => onExportWord(session)}
                      className='h-8 w-8 text-sky-700 hover:text-sky-900 hover:bg-sky-50 dark:hover:bg-slate-800'
                      title='Xuất file Word (.doc)'
                    >
                      <FileDown className='h-3.5 w-3.5' />
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant='ghost'
                          size='icon'
                          className='h-8 w-8 text-slate-500 hover:text-slate-900'
                        >
                          <MoreHorizontal className='h-4 w-4' />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align='end' className='w-48'>
                        <DropdownMenuItem asChild>
                          <Link to='/giao-ban/$id' params={{ id: session.id }}>
                            <Eye className='mr-2 h-3.5 w-3.5' /> Chi tiết / Sửa
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onExportWord(session)}>
                          <FileDown className='mr-2 h-3.5 w-3.5 text-sky-600' /> Xuất file Word (.doc)
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => onDelete(session)}
                          className='text-rose-600 focus:text-rose-700 focus:bg-rose-50 dark:focus:bg-rose-950/50'
                        >
                          <Trash2 className='mr-2 h-3.5 w-3.5' /> Xóa biên bản
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
