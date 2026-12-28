import { type ToGiamSatData } from '../../types'
import { clampNonNegativeInt } from '../../utils/validation'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface SectionToGiamSatProps {
  data: ToGiamSatData
  onChange: (updated: ToGiamSatData) => void
}

function calcRate(total: number, reached: number): number {
  if (!total || total <= 0) return 0
  const rate = (reached / total) * 100
  return Math.min(Math.round(rate * 10) / 10, 100)
}

export function SectionToGiamSat({ data, onChange }: SectionToGiamSatProps) {
  const handleVSTKhoa = (field: 'total' | 'reached', val: number) => {
    const total = field === 'total' ? val : data.veSinhTayCacKhoa.total
    const reached = field === 'reached' ? val : data.veSinhTayCacKhoa.reached
    const rate = calcRate(total, reached)
    onChange({ ...data, veSinhTayCacKhoa: { total, reached, rate } })
  }

  const handleVSTCamera = (field: 'total' | 'reached', val: number) => {
    const total = field === 'total' ? val : data.veSinhTayGMHSQuaCamera.total
    const reached = field === 'reached' ? val : data.veSinhTayGMHSQuaCamera.reached
    const rate = calcRate(total, reached)
    onChange({ ...data, veSinhTayGMHSQuaCamera: { total, reached, rate } })
  }

  const handleVSPM = (field: 'total' | 'reached', val: number) => {
    const total = field === 'total' ? val : data.veSinhPhongMo.total
    const reached = field === 'reached' ? val : data.veSinhPhongMo.reached
    const rate = calcRate(total, reached)
    onChange({ ...data, veSinhPhongMo: { total, reached, rate } })
  }

  return (
    <div className='space-y-4'>
      {/* Flat Section Title */}
      <div className='pb-2 border-b border-slate-200 dark:border-slate-700'>
        <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
          <span className='w-2 h-2 rounded-full bg-emerald-600' />
          II. Tổ Giám sát
        </h2>
      </div>

      {/* Mobile Card Layout for Compliance (< sm) */}
      <div className='sm:hidden space-y-3'>
        {[
          {
            label: 'Vệ sinh tay các khoa',
            metric: data.veSinhTayCacKhoa,
            onChange: handleVSTKhoa,
          },
          {
            label: 'VST Gây mê hồi sức (Camera)',
            metric: data.veSinhTayGMHSQuaCamera,
            onChange: handleVSTCamera,
          },
          {
            label: 'Vệ sinh phòng mổ',
            metric: data.veSinhPhongMo,
            onChange: handleVSPM,
          },
        ].map((item) => {
          const isInvalid = item.metric.reached > item.metric.total
          return (
            <div
              key={item.label}
              className={`rounded-xl border p-3 space-y-2.5 ${
                isInvalid
                  ? 'border-rose-300 bg-rose-50/40 dark:border-rose-800 dark:bg-rose-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40'
              }`}
            >
              <div className='flex items-center justify-between gap-2'>
                <span className='text-sm font-semibold text-slate-800 dark:text-slate-200'>
                  {item.label}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-bold shrink-0 ${
                    isInvalid
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                      : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {item.metric.rate.toFixed(1)}%
                </span>
              </div>
              <div className='grid grid-cols-2 gap-3'>
                <div className='space-y-1'>
                  <span className='text-[11px] text-slate-500 font-medium block'>Lượt đạt</span>
                  <Input
                    type='number'
                    inputMode='numeric'
                    min={0}
                    value={item.metric.reached || ''}
                    onChange={(e) => item.onChange('reached', clampNonNegativeInt(e.target.value))}
                    placeholder='0'
                    className={`h-11 text-base text-center font-bold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 shadow-2xs ${
                      isInvalid ? 'border-rose-500' : 'border-slate-300 dark:border-slate-600'
                    }`}
                  />
                </div>
                <div className='space-y-1'>
                  <span className='text-[11px] text-slate-500 font-medium block'>Tổng lượt</span>
                  <Input
                    type='number'
                    inputMode='numeric'
                    min={0}
                    value={item.metric.total || ''}
                    onChange={(e) => item.onChange('total', clampNonNegativeInt(e.target.value))}
                    placeholder='0'
                    className={`h-11 text-base text-center font-bold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 shadow-2xs ${
                      isInvalid ? 'border-rose-500' : 'border-slate-300 dark:border-slate-600'
                    }`}
                  />
                </div>
              </div>
              {isInvalid && (
                <p className='text-[11px] font-medium text-rose-600 dark:text-rose-400'>
                  Lượt đạt không được lớn hơn tổng lượt!
                </p>
              )}
            </div>
          )
        })}
      </div>

      {/* Desktop Table Layout for Compliance (>= sm) */}
      <div className='hidden sm:block overflow-x-auto'>
        <table className='w-full text-xs text-left'>
          <thead>
            <tr className='text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-700'>
              <th className='py-2.5 font-semibold text-slate-700 dark:text-slate-300'>Chỉ số giám sát tuân thủ</th>
              <th className='py-2.5 text-center w-28'>Lượt đạt</th>
              <th className='py-2.5 text-center w-28'>Tổng lượt</th>
              <th className='py-2.5 text-right w-24'>Tỷ lệ %</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-slate-100 dark:divide-slate-800'>
            {[
              { label: 'Vệ sinh tay các khoa', metric: data.veSinhTayCacKhoa, onChange: handleVSTKhoa },
              {
                label: 'VST Gây mê hồi sức (Camera)',
                metric: data.veSinhTayGMHSQuaCamera,
                onChange: handleVSTCamera,
              },
              { label: 'Vệ sinh phòng mổ', metric: data.veSinhPhongMo, onChange: handleVSPM },
            ].map((row) => {
              const isInvalid = row.metric.reached > row.metric.total
              return (
                <tr key={row.label}>
                  <td className='py-3 font-semibold text-slate-800 dark:text-slate-200'>
                    <div>{row.label}</div>
                    {isInvalid && (
                      <div className='text-[11px] font-medium text-rose-600 dark:text-rose-400 mt-0.5'>
                        Lượt đạt ({row.metric.reached}) lớn hơn tổng lượt ({row.metric.total})
                      </div>
                    )}
                  </td>
                  <td className='py-3 text-center'>
                    <Input
                      type='number'
                      min={0}
                      value={row.metric.reached || ''}
                      onChange={(e) => row.onChange('reached', clampNonNegativeInt(e.target.value))}
                      placeholder='0'
                      className={`h-9 w-20 text-center font-bold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 mx-auto shadow-2xs ${
                        isInvalid ? 'border-rose-500' : 'border-slate-300 dark:border-slate-600'
                      }`}
                    />
                  </td>
                  <td className='py-3 text-center'>
                    <Input
                      type='number'
                      min={0}
                      value={row.metric.total || ''}
                      onChange={(e) => row.onChange('total', clampNonNegativeInt(e.target.value))}
                      placeholder='0'
                      className={`h-9 w-20 text-center font-bold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 mx-auto shadow-2xs ${
                        isInvalid ? 'border-rose-500' : 'border-slate-300 dark:border-slate-600'
                      }`}
                    />
                  </td>
                  <td
                    className={`py-3 text-right font-bold text-sm ${
                      isInvalid ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {row.metric.rate.toFixed(1)}%
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* 4 Flat Inline Metrics */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-3 border-t border-slate-100 dark:border-slate-800'>
        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Ca NKBV phát hiện
          </Label>
          <div className='relative flex items-center'>
            <Input
              type='number'
              inputMode='numeric'
              min={0}
              value={data.caNKBV}
              onChange={(e) => onChange({ ...data, caNKBV: clampNonNegativeInt(e.target.value) })}
              className='h-11 sm:h-10 pr-10 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
            />
            <span className='pointer-events-none absolute right-3 text-xs text-slate-400 font-medium'>ca</span>
          </div>
        </div>

        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Tổng dọn vệ sinh
          </Label>
          <div className='relative flex items-center'>
            <Input
              type='number'
              inputMode='numeric'
              min={0}
              value={data.tongDonVeSinhKhoa}
              onChange={(e) =>
                onChange({ ...data, tongDonVeSinhKhoa: clampNonNegativeInt(e.target.value) })
              }
              className='h-11 sm:h-10 pr-12 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
            />
            <span className='pointer-events-none absolute right-3 text-xs text-slate-400 font-medium'>lượt</span>
          </div>
        </div>

        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Khử khuẩn buồng bệnh
          </Label>
          <div className='relative flex items-center'>
            <Input
              type='number'
              inputMode='numeric'
              min={0}
              value={data.khuKhuanCacKhoa}
              onChange={(e) =>
                onChange({ ...data, khuKhuanCacKhoa: clampNonNegativeInt(e.target.value) })
              }
              className='h-11 sm:h-10 pr-14 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
            />
            <span className='pointer-events-none absolute right-3 text-xs text-slate-400 font-medium'>buồng</span>
          </div>
        </div>

        <div className='space-y-1.5'>
          <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
            Tắm trước phẫu thuật
          </Label>
          <div className='relative flex items-center'>
            <Input
              type='number'
              inputMode='numeric'
              min={0}
              value={data.tamTruocPhauThuat}
              onChange={(e) =>
                onChange({ ...data, tamTruocPhauThuat: clampNonNegativeInt(e.target.value) })
              }
              className='h-11 sm:h-10 pr-10 text-base sm:text-sm font-bold border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
            />
            <span className='pointer-events-none absolute right-3 text-xs text-slate-400 font-medium'>BN</span>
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
          placeholder='Ghi chép các sự cố, ca nghi nhiễm, vấn đề phát sinh khác của Tổ Giám sát...'
          className='mt-1.5 min-h-[72px] text-base sm:text-sm border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
        />
      </div>
    </div>
  )
}
