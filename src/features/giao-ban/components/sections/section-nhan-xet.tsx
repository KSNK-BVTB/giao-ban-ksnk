import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

interface SectionNhanXetProps {
  value: string
  onChange: (val: string) => void
}

export function SectionNhanXet({ value, onChange }: SectionNhanXetProps) {
  return (
    <div className='pt-1 space-y-1.5'>
      <Label className='text-xs font-semibold text-slate-800 dark:text-slate-200'>
        Nhận xét & Chỉ đạo của chủ trì phiên giao ban
      </Label>
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder='Nhập nhận xét, đánh giá chung và kết luận chỉ đạo của buổi giao ban...'
        rows={4}
        className='text-base sm:text-sm leading-relaxed resize-y border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-2xs'
      />
    </div>
  )
}
