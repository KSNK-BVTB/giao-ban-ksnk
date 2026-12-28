import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { AUTHORIZED_LEADERS } from '../../stores/use-giao-ban-store'
import { clampNonNegativeInt } from '../../utils/validation'

interface SectionAdminInfoProps {
  sessionCode?: string
  setSessionCode?: (val: string) => void
  weekNumber?: number
  setWeekNumber?: (val: number) => void
  year?: number
  setYear?: (val: number) => void
  meetingDate: string
  setMeetingDate: (val: string) => void
  hostName: string
  setHostName: (val: string) => void
  secretaryName?: string
  setSecretaryName?: (val: string) => void
  attendeesCount: number
  setAttendeesCount: (val: number) => void
  absentCount: number
  setAbsentCount: (val: number) => void
  absentNames: string
  setAbsentNames: (val: string) => void
  isLeaderUnlocked?: boolean
}

export function SectionAdminInfo({
  meetingDate,
  setMeetingDate,
  hostName,
  setHostName,
  attendeesCount,
  setAttendeesCount,
  absentCount,
  setAbsentCount,
  absentNames,
  setAbsentNames,
  isLeaderUnlocked = false,
}: SectionAdminInfoProps) {
  return (
    <div className='space-y-4'>
      {/* Flat Section Title */}
      <div className='flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700'>
        <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
          <span className='w-2 h-2 rounded-full bg-slate-700 dark:bg-slate-300' />
          I. Thông tin phiên họp
        </h2>
        {!isLeaderUnlocked && (
          <span className='text-[11px] text-amber-700 dark:text-amber-400 font-medium italic'>
            (Người chủ trì & số người tham dự do Lãnh đạo điền khi họp)
          </span>
        )}
      </div>

      {isLeaderUnlocked ? (
        <>
          {/* Clean 3 Columns: Ngày họp (3) - Người chủ trì (5) - Số người tham dự (4) */}
          <div className='grid gap-4 sm:grid-cols-12 pt-1'>
            {/* 1. Ngày họp giao ban */}
            <div className='space-y-1.5 min-w-0 sm:col-span-3'>
              <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
                Ngày họp giao ban
              </Label>
              <Input
                type='date'
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className='w-full h-11 sm:h-10 text-base sm:text-sm font-medium border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
              />
            </div>

            {/* 2. Người chủ trì (Chọn 1 trong 3 lãnh đạo) */}
            <div className='space-y-1.5 min-w-0 sm:col-span-5'>
              <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
                Người chủ trì
              </Label>
              <Select value={hostName || 'none'} onValueChange={(val) => setHostName(val === 'none' ? '' : val)}>
                <SelectTrigger className='w-full h-11 sm:h-10 text-base sm:text-sm font-semibold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs [&>span]:truncate'>
                  <SelectValue placeholder='-- Chọn người chủ trì khi bắt đầu họp --' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='none'>-- Chọn người chủ trì khi bắt đầu họp --</SelectItem>
                  {AUTHORIZED_LEADERS.map((leader) => (
                    <SelectItem key={leader.name} value={leader.name}>
                      {leader.name} — {leader.roleTitle}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 3. Số người tham dự */}
            <div className='space-y-1.5 min-w-0 sm:col-span-4'>
              <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
                Số người tham dự
              </Label>
              <div className='grid grid-cols-2 gap-2'>
                <div className='relative flex items-center'>
                  <span className='pointer-events-none absolute left-3 text-xs text-slate-500 font-medium'>Có:</span>
                  <Input
                    type='number'
                    inputMode='numeric'
                    min={0}
                    value={attendeesCount}
                    onChange={(e) => setAttendeesCount(clampNonNegativeInt(e.target.value))}
                    className='h-11 sm:h-10 pl-10 text-base sm:text-sm font-bold text-emerald-700 dark:text-emerald-400 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
                  />
                </div>
                <div className='relative flex items-center'>
                  <span className='pointer-events-none absolute left-3 text-xs text-slate-500 font-medium'>Vắng:</span>
                  <Input
                    type='number'
                    inputMode='numeric'
                    min={0}
                    value={absentCount}
                    onChange={(e) => setAbsentCount(clampNonNegativeInt(e.target.value))}
                    className='h-11 sm:h-10 pl-13 text-base sm:text-sm font-bold text-rose-600 dark:text-rose-400 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
                  />
                </div>
              </div>
            </div>
          </div>

          {absentCount > 0 && (
            <div className='pt-1'>
              <Label className='text-xs font-semibold text-rose-600'>
                Lý do vắng mặt
              </Label>
              <Input
                value={absentNames}
                onChange={(e) => setAbsentNames(e.target.value)}
                placeholder='Ví dụ: Nguyễn Văn C (Nghỉ phép)...'
                className='mt-1 h-9 text-xs border-rose-300 bg-rose-50/20'
              />
            </div>
          )}
        </>
      ) : (
        /* Chế độ Nhân viên: Chỉ nhập/xem Ngày họp, KHÔNG cho chọn Người chủ trì & Số người tham dự/vắng */
        <div className='grid gap-4 sm:grid-cols-12 pt-1 items-end'>
          <div className='space-y-1.5 min-w-0 sm:col-span-4'>
            <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
              Ngày họp giao ban
            </Label>
            <Input
              type='date'
              value={meetingDate}
              onChange={(e) => setMeetingDate(e.target.value)}
              className='w-full h-11 sm:h-10 text-base sm:text-sm font-medium border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
            />
          </div>

          <div className='sm:col-span-8'>
            <div className='min-h-10 px-3.5 py-2.5 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-4 gap-y-1'>
              {hostName || attendeesCount > 0 || absentCount > 0 ? (
                <>
                  <span>
                    <strong className='text-slate-700 dark:text-slate-300'>Người chủ trì:</strong>{' '}
                    {hostName || <span className='italic text-slate-400'>Chưa chọn</span>}
                  </span>
                  <span>
                    <strong className='text-slate-700 dark:text-slate-300'>Tham dự:</strong>{' '}
                    <span className='font-semibold text-emerald-700 dark:text-emerald-400'>{attendeesCount} có mặt</span>
                    {' / '}
                    <span className='font-semibold text-rose-600 dark:text-rose-400'>{absentCount} vắng</span>
                    {absentCount > 0 && absentNames ? ` (${absentNames})` : ''}
                  </span>
                </>
              ) : (
                <span className='italic text-slate-500'>
                  Người chủ trì và số người tham dự / vắng sẽ do Lãnh đạo tự điền khi buổi giao ban diễn ra.
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
