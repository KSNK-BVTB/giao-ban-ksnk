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
}: SectionAdminInfoProps) {
  return (
    <div className='space-y-4'>
      {/* Flat Section Title */}
      <div className='pb-2 border-b border-slate-200 dark:border-slate-700'>
        <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
          <span className='w-2 h-2 rounded-full bg-slate-700 dark:bg-slate-300' />
          I. Thông tin phiên họp
        </h2>
      </div>

      {/* Clean 3 Columns: Ngày họp - Người chủ trì - Quân số */}
      <div className='grid gap-4 sm:grid-cols-3 pt-1'>
        {/* 1. Ngày họp giao ban */}
        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Ngày họp giao ban
          </Label>
          <Input
            type='date'
            value={meetingDate}
            onChange={(e) => setMeetingDate(e.target.value)}
            className='h-10 text-xs font-medium border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
          />
        </div>

        {/* 2. Người chủ trì (Chọn 1 trong 3 lãnh đạo) */}
        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Người chủ trì
          </Label>
          <Select value={hostName || 'none'} onValueChange={(val) => setHostName(val === 'none' ? '' : val)}>
            <SelectTrigger className='h-10 text-xs font-semibold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'>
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

        {/* 3. Quân số tham dự */}
        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Quân số tham dự
          </Label>
          <div className='grid grid-cols-2 gap-2'>
            <div className='flex items-center gap-1.5'>
              <span className='text-xs text-slate-600 dark:text-slate-400 font-medium'>Có:</span>
              <Input
                type='number'
                min={0}
                value={attendeesCount}
                onChange={(e) => setAttendeesCount(parseInt(e.target.value) || 0)}
                className='h-10 text-xs font-bold text-emerald-700 dark:text-emerald-400 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
              />
            </div>
            <div className='flex items-center gap-1.5'>
              <span className='text-xs text-slate-600 dark:text-slate-400 font-medium'>Vắng:</span>
              <Input
                type='number'
                min={0}
                value={absentCount}
                onChange={(e) => setAbsentCount(parseInt(e.target.value) || 0)}
                className='h-10 text-xs font-bold text-rose-600 dark:text-rose-400 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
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
    </div>
  )
}
