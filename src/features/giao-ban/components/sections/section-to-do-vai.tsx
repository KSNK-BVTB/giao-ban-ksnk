import { type ToDoVaiData } from '../../types'
import { clampNonNegativeFloat, clampNonNegativeInt } from '../../utils/validation'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface SectionToDoVaiProps {
  data: ToDoVaiData
  onChange: (updated: ToDoVaiData) => void
}

export function SectionToDoVai({ data, onChange }: SectionToDoVaiProps) {
  return (
    <div className='space-y-4'>
      {/* Flat Section Title */}
      <div className='pb-2 border-b border-slate-200 dark:border-slate-700'>
        <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
          <span className='w-2 h-2 rounded-full bg-amber-600' />
          IV. Tổ Đồ vải & Giặt là
        </h2>
      </div>

      {/* 2 Flat Columns */}
      <div className='grid gap-4 sm:grid-cols-2 pt-1'>
        {/* Hóa chất Javen */}
        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Hóa chất Javen tiêu hao
          </Label>
          <div className='relative flex items-center'>
            <Input
              type='number'
              inputMode='decimal'
              min={0}
              value={data.javenLit || ''}
              onChange={(e) =>
                onChange({ ...data, javenLit: clampNonNegativeFloat(e.target.value) })
              }
              placeholder='0'
              className='h-11 sm:h-10 pr-10 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
            />
            <span className='pointer-events-none absolute right-3 text-xs text-slate-400 font-medium'>lít</span>
          </div>
        </div>

        {/* Giấy vệ sinh */}
        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Giấy vệ sinh cấp phát
          </Label>
          <div className='relative flex items-center'>
            <Input
              type='number'
              inputMode='numeric'
              min={0}
              value={data.giayPhatRa || ''}
              onChange={(e) =>
                onChange({ ...data, giayPhatRa: clampNonNegativeInt(e.target.value) })
              }
              placeholder='0'
              className='h-11 sm:h-10 pr-12 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
            />
            <span className='pointer-events-none absolute right-3 text-xs text-slate-400 font-medium'>cuộn</span>
          </div>
        </div>
      </div>

      {/* Các vấn đề khác trong tuần */}
      <div className='pt-2'>
        <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
          Các vấn đề khác trong tuần
        </Label>
        <Textarea
          rows={2}
          value={data.otherIssues || ''}
          onChange={(e) => onChange({ ...data, otherIssues: e.target.value })}
          placeholder='Ghi chép sự cố máy giặt, thiếu đồ vải, tồn đọng hoặc vấn đề khác...'
          className='mt-1.5 min-h-[72px] text-base sm:text-sm border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
        />
      </div>
    </div>
  )
}
