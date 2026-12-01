import { ToGiamSatData } from '../../types'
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
        ].map((item) => (
          <div
            key={item.label}
            className='rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-3 space-y-2.5'
          >
            <div className='flex items-center justify-between gap-2'>
              <span className='text-sm font-semibold text-slate-800 dark:text-slate-200'>
                {item.label}
              </span>
              <span className='px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold shrink-0'>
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
                  onChange={(e) => item.onChange('reached', parseInt(e.target.value) || 0)}
                  placeholder='0'
                  className='h-11 text-base text-center font-bold text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
                />
              </div>
              <div className='space-y-1'>
                <span className='text-[11px] text-slate-500 font-medium block'>Tổng lượt</span>
                <Input
                  type='number'
                  inputMode='numeric'
                  min={0}
                  value={item.metric.total || ''}
                  onChange={(e) => item.onChange('total', parseInt(e.target.value) || 0)}
                  placeholder='0'
                  className='h-11 text-base text-center font-bold text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
                />
              </div>
            </div>
          </div>
        ))}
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
            {/* 1. VST các khoa */}
            <tr>
              <td className='py-3 font-semibold text-slate-800 dark:text-slate-200'>
                Vệ sinh tay các khoa
              </td>
              <td className='py-3 text-center'>
                <Input
                  type='number'
                  min={0}
                  value={data.veSinhTayCacKhoa.reached || ''}
                  onChange={(e) => handleVSTKhoa('reached', parseInt(e.target.value) || 0)}
                  placeholder='0'
                  className='h-9 w-20 text-center font-bold text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 mx-auto shadow-2xs'
                />
              </td>
              <td className='py-3 text-center'>
                <Input
                  type='number'
                  min={0}
                  value={data.veSinhTayCacKhoa.total || ''}
                  onChange={(e) => handleVSTKhoa('total', parseInt(e.target.value) || 0)}
                  placeholder='0'
                  className='h-9 w-20 text-center font-bold text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 mx-auto shadow-2xs'
                />
              </td>
              <td className='py-3 text-right font-bold text-sm text-slate-900 dark:text-white'>
                {data.veSinhTayCacKhoa.rate.toFixed(1)}%
              </td>
            </tr>

            {/* 2. VST GMHS qua Camera */}
            <tr>
              <td className='py-3 font-semibold text-slate-800 dark:text-slate-200'>
                VST Gây mê hồi sức (Camera)
              </td>
              <td className='py-3 text-center'>
                <Input
                  type='number'
                  min={0}
                  value={data.veSinhTayGMHSQuaCamera.reached || ''}
                  onChange={(e) => handleVSTCamera('reached', parseInt(e.target.value) || 0)}
                  placeholder='0'
                  className='h-9 w-20 text-center font-bold text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 mx-auto shadow-2xs'
                />
              </td>
              <td className='py-3 text-center'>
                <Input
                  type='number'
                  min={0}
                  value={data.veSinhTayGMHSQuaCamera.total || ''}
                  onChange={(e) => handleVSTCamera('total', parseInt(e.target.value) || 0)}
                  placeholder='0'
                  className='h-9 w-20 text-center font-bold text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 mx-auto shadow-2xs'
                />
              </td>
              <td className='py-3 text-right font-bold text-sm text-slate-900 dark:text-white'>
                {data.veSinhTayGMHSQuaCamera.rate.toFixed(1)}%
              </td>
            </tr>

            {/* 3. Vệ sinh phòng mổ */}
            <tr>
              <td className='py-3 font-semibold text-slate-800 dark:text-slate-200'>
                Vệ sinh phòng mổ
              </td>
              <td className='py-3 text-center'>
                <Input
                  type='number'
                  min={0}
                  value={data.veSinhPhongMo.reached || ''}
                  onChange={(e) => handleVSPM('reached', parseInt(e.target.value) || 0)}
                  placeholder='0'
                  className='h-9 w-20 text-center font-bold text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 mx-auto shadow-2xs'
                />
              </td>
              <td className='py-3 text-center'>
                <Input
                  type='number'
                  min={0}
                  value={data.veSinhPhongMo.total || ''}
                  onChange={(e) => handleVSPM('total', parseInt(e.target.value) || 0)}
                  placeholder='0'
                  className='h-9 w-20 text-center font-bold text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 mx-auto shadow-2xs'
                />
              </td>
              <td className='py-3 text-right font-bold text-sm text-slate-900 dark:text-white'>
                {data.veSinhPhongMo.rate.toFixed(1)}%
              </td>
            </tr>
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
              onChange={(e) => onChange({ ...data, caNKBV: parseInt(e.target.value) || 0 })}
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
                onChange({ ...data, tongDonVeSinhKhoa: parseInt(e.target.value) || 0 })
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
                onChange({ ...data, khuKhuanCacKhoa: parseInt(e.target.value) || 0 })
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
                onChange({ ...data, tamTruocPhauThuat: parseInt(e.target.value) || 0 })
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
