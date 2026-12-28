import { useRef, useState } from 'react'
import { CheckCircle2, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import { type SignatureData } from '../types'
import { AUTHORIZED_LEADERS, useGiaoBanStore } from '../stores/use-giao-ban-store'

interface SignatureManagerProps {
  signature?: SignatureData
  onSign: (sig: SignatureData) => void
  onRemoveSign?: () => void
  hostName: string
  disabled?: boolean
}

const MAX_SIGNATURE_FILE_BYTES = 2 * 1024 * 1024
const ALLOWED_SIGNATURE_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_SIGNATURE_WIDTH = 400

async function resizeSignatureImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh'))
    reader.onload = (event) => {
      const src = event.target?.result
      if (typeof src !== 'string') {
        reject(new Error('Dữ liệu ảnh không hợp lệ'))
        return
      }
      const img = new Image()
      img.onerror = () => reject(new Error('Không thể giải mã hình ảnh'))
      img.onload = () => {
        const scale = img.width > MAX_SIGNATURE_WIDTH ? MAX_SIGNATURE_WIDTH / img.width : 1
        const width = Math.max(1, Math.round(img.width * scale))
        const height = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(src)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/png'))
      }
      img.src = src
    }
    reader.readAsDataURL(file)
  })
}

export function SignatureManager({
  signature,
  onSign,
  onRemoveSign,
  hostName,
  disabled = false,
}: SignatureManagerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const { presetSignatures } = useGiaoBanStore()
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false)

  // Chỉ khớp theo đúng người chủ trì đã chọn (không tự động fallback sang lãnh đạo đầu tiên)
  const currentLeader = hostName
    ? AUTHORIZED_LEADERS.find((l) => l.name === hostName)
    : undefined

  const storedPreset = currentLeader
    ? presetSignatures.find((p) => p.name === currentLeader.name)
    : undefined

  const activeRoleTitle = signature?.roleTitle || currentLeader?.roleTitle || ''
  const activeSignerName = signature?.signedBy || currentLeader?.name || ''
  const activeSignatureUrl =
    signature?.signatureDataUrl ||
    storedPreset?.signatureDataUrl ||
    currentLeader?.signatureDataUrl ||
    ''

  const hasHostOrSignature = Boolean(activeSignerName)

  // Tải ảnh chữ ký: kiểm tra dung lượng/định dạng, nén về <= 400px, chỉ cập nhật state form (không tự duyệt)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!activeSignerName) {
      toast.error('Vui lòng chọn Người chủ trì phiên họp trước khi tải file chữ ký!')
      return
    }

    if (!ALLOWED_SIGNATURE_TYPES.includes(file.type)) {
      toast.error('Chỉ hỗ trợ ảnh chữ ký định dạng PNG, JPG hoặc WebP!')
      return
    }

    if (file.size > MAX_SIGNATURE_FILE_BYTES) {
      toast.error('Dung lượng ảnh chữ ký quá lớn (tối đa 2 MB). Vui lòng chọn ảnh nhẹ hơn!')
      return
    }

    try {
      const compressedDataUrl = await resizeSignatureImage(file)
      onSign({
        signedBy: activeSignerName,
        roleTitle: activeRoleTitle || 'Lãnh đạo Khoa',
        signatureDataUrl: compressedDataUrl,
        signatureType: 'upload',
        signedAt: new Date().toISOString(),
      })
      toast.success(
        `Đã nạp ảnh chữ ký cho ${activeSignerName}. Bấm "Lưu cập nhật" / "Lưu & Hoàn tất" để lưu lên máy chủ!`
      )
    } catch {
      toast.error('Không thể xử lý tệp ảnh chữ ký. Vui lòng thử ảnh khác!')
    }
  }

  return (
    <div className='space-y-4'>
      {/* Flat Section Title */}
      <div className='flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700'>
        <h2 className='text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wide flex items-center gap-2'>
          <span className='w-2 h-2 rounded-full bg-teal-600' />
          Phê duyệt & Chữ ký Lãnh đạo
        </h2>
        <span className='px-2.5 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1'>
          <CheckCircle2 className='w-3.5 h-3.5' /> Tự động theo người chủ trì
        </span>
      </div>

      {hasHostOrSignature ? (
        <div className='rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-6'>
          <div className='space-y-1 text-center sm:text-left'>
            <span className='text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400'>
              {activeRoleTitle}
            </span>
            <div className='text-lg sm:text-xl font-black text-slate-900 dark:text-white'>
              {activeSignerName}
            </div>
            <p className='text-xs text-slate-500'>
              Chữ ký điện tử chỉ được ghi nhận chính thức khi bạn bấm Lưu & Hoàn tất
            </p>
          </div>

          <div className='flex flex-col items-center gap-2'>
            <div className='p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-center min-w-[220px] h-24'>
              {activeSignatureUrl ? (
                <img
                  src={activeSignatureUrl}
                  alt={activeSignerName}
                  className='max-h-20 max-w-full object-contain'
                />
              ) : (
                <span className='text-xs italic text-slate-400'>Chưa có ảnh chữ ký</span>
              )}
            </div>

            {!disabled && (
              <div className='flex items-center gap-2'>
                <input
                  type='file'
                  ref={fileInputRef}
                  accept='image/png,image/jpeg,image/webp'
                  onChange={(e) => void handleFileUpload(e)}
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
                {signature && onRemoveSign && (
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    onClick={() => setConfirmRemoveOpen(true)}
                    className='h-7 text-[11px] text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 gap-1'
                  >
                    <Trash2 className='w-3 h-3' />
                    <span>Gỡ chữ ký</span>
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className='rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 p-6 text-center text-xs text-slate-500 dark:text-slate-400'>
          Vui lòng chọn <strong>Người chủ trì</strong> ở mục I để tự động nạp chữ ký điện tử tương ứng.
        </div>
      )}

      <AlertDialog open={confirmRemoveOpen} onOpenChange={setConfirmRemoveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className='text-base'>
              Xác nhận gỡ chữ ký lãnh đạo?
            </AlertDialogTitle>
            <AlertDialogDescription className='text-xs'>
              Biên bản sẽ chuyển về trạng thái bản nháp cho tới khi Lãnh đạo ký duyệt lại.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onRemoveSign?.()
                setConfirmRemoveOpen(false)
              }}
              className='bg-rose-600 hover:bg-rose-700 text-white'
            >
              Đồng ý gỡ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
