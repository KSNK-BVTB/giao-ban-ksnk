import { type ToXuLyChatThaiData } from '../../types'
import { clampNonNegativeFloat, clampNonNegativeInt } from '../../utils/validation'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface SectionToChatThaiProps {
  data: ToXuLyChatThaiData
  onChange: (updated: ToXuLyChatThaiData) => void
}

export function SectionToChatThai({ data, onChange }: SectionToChatThaiProps) {
  return (
    <div className='space-y-4'>
      {/* Flat Section Title */}
      <div className='pb-2 border-b border-slate-200 dark:border-slate-700'>
        <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
          <span className='w-2 h-2 rounded-full bg-rose-600' />
          V. Tổ Xử lý chất thải & Môi trường
        </h2>
      </div>

      {/* 3 Flat Columns */}
      <div className='grid gap-4 sm:grid-cols-3 pt-1'>
        {/* Rác nguy hại y tế */}
        <div className='space-y-2'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Rác lây nhiễm nguy hại
          </Label>
          <div className='grid grid-cols-2 gap-2'>
            <div>
              <span className='text-[11px] text-slate-500 font-medium block mb-1'>Số chuyến</span>
              <Input
                type='number'
                min={0}
                value={data.chatThaiNguyHai?.chuyen || ''}
                onChange={(e) =>
                  onChange({
                    ...data,
                    chatThaiNguyHai: {
                      ...data.chatThaiNguyHai,
                      chuyen: clampNonNegativeInt(e.target.value),
                    },
                  })
                }
                placeholder='0'
                className='h-11 sm:h-10 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
              />
            </div>
            <div>
              <span className='text-[11px] text-slate-500 font-medium block mb-1'>Khối lượng (kg)</span>
              <Input
                type='number'
                min={0}
                value={data.chatThaiNguyHai?.kg || ''}
                onChange={(e) =>
                  onChange({
                    ...data,
                    chatThaiNguyHai: {
                      ...data.chatThaiNguyHai,
                      kg: clampNonNegativeFloat(e.target.value),
                    },
                  })
                }
                placeholder='0'
                className='h-11 sm:h-10 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
              />
            </div>
          </div>
        </div>

        {/* Rác sinh hoạt */}
        <div className='space-y-2'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Rác thải sinh hoạt
          </Label>
          <div className='grid grid-cols-2 gap-2'>
            <div>
              <span className='text-[11px] text-slate-500 font-medium block mb-1'>Số chuyến</span>
              <Input
                type='number'
                min={0}
                value={data.chatThaiSinhHoat?.chuyen || ''}
                onChange={(e) =>
                  onChange({
                    ...data,
                    chatThaiSinhHoat: {
                      ...data.chatThaiSinhHoat,
                      chuyen: clampNonNegativeInt(e.target.value),
                    },
                  })
                }
                placeholder='0'
                className='h-11 sm:h-10 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
              />
            </div>
            <div>
              <span className='text-[11px] text-slate-500 font-medium block mb-1'>Khối lượng (kg)</span>
              <Input
                type='number'
                min={0}
                value={data.chatThaiSinhHoat?.kg || ''}
                onChange={(e) =>
                  onChange({
                    ...data,
                    chatThaiSinhHoat: {
                      ...data.chatThaiSinhHoat,
                      kg: clampNonNegativeFloat(e.target.value),
                    },
                  })
                }
                placeholder='0'
                className='h-11 sm:h-10 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
              />
            </div>
          </div>
        </div>

        {/* Tắc nhà vệ sinh */}
        <div className='space-y-2'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Sự cố tắc nhà vệ sinh
          </Label>
          <div className='grid grid-cols-2 gap-2'>
            <div>
              <span className='text-[11px] text-slate-500 font-medium block mb-1'>Tổng sự cố</span>
              <Input
                type='number'
                min={0}
                value={data.nhaVeSinhTac?.tongSo || ''}
                onChange={(e) =>
                  onChange({
                    ...data,
                    nhaVeSinhTac: {
                      ...data.nhaVeSinhTac,
                      tongSo: clampNonNegativeInt(e.target.value),
                    },
                  })
                }
                placeholder='0'
                className={`h-11 sm:h-10 text-base sm:text-sm font-bold bg-white dark:bg-slate-900 shadow-2xs ${
                  (data.nhaVeSinhTac?.daXuLy || 0) > (data.nhaVeSinhTac?.tongSo || 0)
                    ? 'border-rose-500'
                    : 'border-slate-300 dark:border-slate-600'
                }`}
              />
            </div>
            <div>
              <span className='text-[11px] text-slate-500 font-medium block mb-1'>Đã giải quyết</span>
              <Input
                type='number'
                min={0}
                value={data.nhaVeSinhTac?.daXuLy || ''}
                onChange={(e) =>
                  onChange({
                    ...data,
                    nhaVeSinhTac: {
                      ...data.nhaVeSinhTac,
                      daXuLy: clampNonNegativeInt(e.target.value),
                    },
                  })
                }
                placeholder='0'
                className={`h-11 sm:h-10 text-base sm:text-sm font-bold bg-white dark:bg-slate-900 shadow-2xs ${
                  (data.nhaVeSinhTac?.daXuLy || 0) > (data.nhaVeSinhTac?.tongSo || 0)
                    ? 'border-rose-500 text-rose-600 dark:text-rose-400'
                    : 'border-slate-300 dark:border-slate-600 text-emerald-700 dark:text-emerald-400'
                }`}
              />
            </div>
          </div>
          {(data.nhaVeSinhTac?.daXuLy || 0) > (data.nhaVeSinhTac?.tongSo || 0) && (
            <p className='text-[11px] font-medium text-rose-600 dark:text-rose-400'>
              Số đã giải quyết không được lớn hơn tổng sự cố!
            </p>
          )}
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
          placeholder='Ghi chép sự cố phát sinh thu gom rác, tắc cống, vệ sinh ngoại cảnh...'
          className='mt-1.5 min-h-[72px] text-base sm:text-sm border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
        />
      </div>
    </div>
  )
}
