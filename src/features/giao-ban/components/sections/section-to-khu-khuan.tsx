import { type ToKhuKhuanData } from '../../types'
import { clampNonNegativeInt } from '../../utils/validation'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface SectionToKhuKhuanProps {
  data: ToKhuKhuanData
  onChange: (updated: ToKhuKhuanData) => void
}

export function SectionToKhuKhuan({ data, onChange }: SectionToKhuKhuanProps) {
  return (
    <div className='space-y-4'>
      {/* Flat Section Title */}
      <div className='pb-2 border-b border-slate-200 dark:border-slate-700'>
        <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
          <span className='w-2 h-2 rounded-full bg-blue-600' />
          III. Tổ Khử khuẩn – Tiệt khuẩn
        </h2>
      </div>

      {/* 4 Clean Columns */}
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-1'>
        {/* Nội soi mềm */}
        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Nội soi mềm
          </Label>
          <div className='relative flex items-center'>
            <Input
              type='number'
              inputMode='numeric'
              min={0}
              value={data.noiSoi || ''}
              onChange={(e) => onChange({ ...data, noiSoi: clampNonNegativeInt(e.target.value) })}
              placeholder='0'
              className='h-11 sm:h-10 pr-10 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
            />
            <span className='pointer-events-none absolute right-3 text-xs text-slate-400 font-medium'>bộ</span>
          </div>
        </div>

        {/* Không chịu nhiệt */}
        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Không chịu nhiệt
          </Label>
          <div className='relative flex items-center'>
            <Input
              type='number'
              inputMode='numeric'
              min={0}
              value={data.khongChiuNhiet || ''}
              onChange={(e) =>
                onChange({ ...data, khongChiuNhiet: clampNonNegativeInt(e.target.value) })
              }
              placeholder='0'
              className='h-11 sm:h-10 pr-10 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
            />
            <span className='pointer-events-none absolute right-3 text-xs text-slate-400 font-medium'>bộ</span>
          </div>
        </div>

        {/* Hấp chịu nhiệt */}
        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Hấp chịu nhiệt (Vải / Sắt)
          </Label>
          <div className='grid grid-cols-2 gap-2'>
            <div className='relative flex items-center'>
              <Input
                type='number'
                inputMode='numeric'
                min={0}
                value={data.chiuNhietDoVai || ''}
                onChange={(e) =>
                  onChange({ ...data, chiuNhietDoVai: clampNonNegativeInt(e.target.value) })
                }
                placeholder='0'
                className='h-11 sm:h-10 pr-9 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
                title='Số bộ đồ vải'
              />
              <span className='pointer-events-none absolute right-2.5 text-[11px] text-slate-400 font-medium'>vải</span>
            </div>
            <div className='relative flex items-center'>
              <Input
                type='number'
                inputMode='numeric'
                min={0}
                value={data.chiuNhietDoSắt || ''}
                onChange={(e) =>
                  onChange({ ...data, chiuNhietDoSắt: clampNonNegativeInt(e.target.value) })
                }
                placeholder='0'
                className='h-11 sm:h-10 pr-9 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
                title='Số bộ đồ sắt'
              />
              <span className='pointer-events-none absolute right-2.5 text-[11px] text-slate-400 font-medium'>sắt</span>
            </div>
          </div>
        </div>

        {/* Mức độ cao */}
        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Khử khuẩn mức độ cao
          </Label>
          <div className='relative flex items-center'>
            <Input
              type='number'
              inputMode='numeric'
              min={0}
              value={data.mucDoCao || ''}
              onChange={(e) =>
                onChange({ ...data, mucDoCao: clampNonNegativeInt(e.target.value) })
              }
              placeholder='0'
              className='h-11 sm:h-10 pr-10 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
            />
            <span className='pointer-events-none absolute right-3 text-xs text-slate-400 font-medium'>bộ</span>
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
          placeholder='Ghi chép sự cố máy hấp, lò sấy, hỏng hóc hoặc thiết bị tồn đọng...'
          className='mt-1.5 min-h-[72px] text-base sm:text-sm border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
        />
      </div>
    </div>
  )
}
