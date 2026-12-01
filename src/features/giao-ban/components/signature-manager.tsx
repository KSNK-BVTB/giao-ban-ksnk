import { useRef } from 'react'
import { CheckCircle2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { SignatureData } from '../types'
import { AUTHORIZED_LEADERS, useGiaoBanStore } from '../stores/use-giao-ban-store'

interface SignatureManagerProps {
  signature?: SignatureData
  onSign: (sig: SignatureData) => void
  onRemoveSign?: () => void
  hostName: string
}

export function SignatureManager({
  signature,
  onSign,
  hostName,
}: SignatureManagerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const { presetSignatures } = useGiaoBanStore()

  // Find the leader matching the selected hostName
  const currentLeader =
    AUTHORIZED_LEADERS.find((l) => l.name === hostName) ||
    AUTHORIZED_LEADERS[0]

  // Check if there is an updated preset in store
  const storedPreset = presetSignatures.find(
    (p) => p.name === currentLeader.name
  )

  const activeRoleTitle = signature?.roleTitle || currentLeader.roleTitle
  const activeSignerName = signature?.signedBy || currentLeader.name
  const activeSignatureUrl =
    signature?.signatureDataUrl ||
    storedPreset?.signatureDataUrl ||
    currentLeader.signatureDataUrl

  // Handle uploading custom signature file for this leader
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn tệp hình ảnh (PNG, JPG, SVG)!')
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const result = event.target?.result as string
      if (result) {
        onSign({
          signedBy: activeSignerName,
          roleTitle: activeRoleTitle,
          signatureDataUrl: result,
          signatureType: 'upload',
          signedAt: new Date().toISOString(),
        })
        toast.success(`Đã cập nhật file chữ ký cho ${activeSignerName}!`)
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className='space-y-4'>
      {/* Flat Section Title */}
      <div className='flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700'>
        <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
          <span className='w-2 h-2 rounded-full bg-teal-600' />
          VII. Phê duyệt & Chữ ký Lãnh đạo
        </h2>
        <span className='px-2.5 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1'>
          <CheckCircle2 className='w-3.5 h-3.5' /> Tự động theo người chủ trì
        </span>
      </div>

      {/* Clean Leader Signature Certificate Box (No text inputs to type) */}
      <div className='rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-6'>
        <div className='space-y-1 text-center sm:text-left'>
          <span className='text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400'>
            {activeRoleTitle}
          </span>
          <div className='text-lg sm:text-xl font-black text-slate-900 dark:text-white'>
            {activeSignerName}
          </div>
          <p className='text-xs text-slate-500'>
            Chữ ký điện tử tự động chèn theo Người chủ trì phiên họp
          </p>
        </div>

        <div className='flex flex-col items-center gap-2'>
          <div className='p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-center min-w-[220px] h-24'>
            <img
              src={activeSignatureUrl}
              alt={activeSignerName}
              className='max-h-20 max-w-full object-contain'
            />
          </div>

          <div>
            <input
              type='file'
              ref={fileInputRef}
              accept='image/*'
              onChange={handleFileUpload}
              className='hidden'
            />
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={() => fileInputRef.current?.click()}
              className='h-7 text-[11px] text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 gap-1'
            >
              <Upload className='w-3 h-3' />
              <span>Thay file chữ ký</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
