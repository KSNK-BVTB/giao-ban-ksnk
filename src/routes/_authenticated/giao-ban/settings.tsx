import { useState, useRef } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  PenTool,
  Upload,
  Plus,
  Trash2,
  RotateCcw,
  UserCheck,
  ShieldAlert,
  KeyRound,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { useGiaoBanStore } from '@/features/giao-ban/stores/use-giao-ban-store'
import { useAuthRoleStore } from '@/features/giao-ban/stores/use-auth-role-store'
import { LeaderUnlockDialog } from '@/features/giao-ban/components/leader-unlock-dialog'
import { LeaderPresetSignature } from '@/features/giao-ban/types'

export const Route = createFileRoute('/_authenticated/giao-ban/settings')({
  component: GiaoBanSettingsPage,
})

function GiaoBanSettingsPage() {
  const { presetSignatures, addPresetSignature, removePresetSignature } = useGiaoBanStore()
  const { isLeaderUnlocked } = useAuthRoleStore()
  const [isUnlockOpen, setIsUnlockOpen] = useState(false)

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [name, setName] = useState('')
  const [roleTitle, setRoleTitle] = useState('Phó Trưởng Khoa')
  const [activeTab, setActiveTab] = useState<'draw' | 'upload'>('draw')
  const [uploadedUrl, setUploadedUrl] = useState('')

  // Canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [hasDrawn, setHasDrawn] = useState(false)

  if (!isLeaderUnlocked) {
    return (
      <div className='max-w-md mx-auto my-12 p-8 text-center space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm'>
        <div className='mx-auto w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 border border-amber-200 dark:border-amber-800'>
          <ShieldAlert className='w-6 h-6' />
        </div>
        <h2 className='text-base font-bold text-slate-900 dark:text-white'>
          Khu Vực Dành Cho Lãnh Đạo Khoa
        </h2>
        <p className='text-xs text-slate-500 leading-relaxed'>
          Trang cài đặt và quản lý phôi chữ ký số yêu cầu quyền Lãnh đạo Khoa. Vui lòng mở khóa bằng mã PIN để truy cập.
        </p>
        <div className='pt-2 flex flex-col sm:flex-row gap-2 justify-center'>
          <Button asChild variant='outline' size='sm'>
            <Link to='/giao-ban'>Về Cổng Nhập Liệu</Link>
          </Button>
          <Button size='sm' className='bg-teal-700 hover:bg-teal-800 text-white gap-1.5' onClick={() => setIsUnlockOpen(true)}>
            <KeyRound className='w-3.5 h-3.5' />
            <span>Mở khóa Lãnh đạo</span>
          </Button>
        </div>
        <LeaderUnlockDialog open={isUnlockOpen} onOpenChange={setIsUnlockOpen} />
      </div>
    )
  }

  const handleClearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      setHasDrawn(false)
    }
  }

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#0f766e'

    setIsDrawing(true)
    setHasDrawn(true)

    const rect = canvas.getBoundingClientRect()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY

    ctx.beginPath()
    ctx.moveTo(clientX - rect.left, clientY - rect.top)
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY

    ctx.lineTo(clientX - rect.left, clientY - rect.top)
    ctx.stroke()
  }

  const stopDrawing = () => {
    setIsDrawing(false)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn file hình ảnh!')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setUploadedUrl(reader.result as string)
      toast.success('Đã tải ảnh chữ ký thành công!')
    }
    reader.readAsDataURL(file)
  }

  const handleCreatePreset = () => {
    if (!name.trim()) {
      toast.error('Vui lòng nhập họ tên Lãnh đạo khoa!')
      return
    }

    let signatureDataUrl = ''
    if (activeTab === 'draw') {
      if (!hasDrawn || !canvasRef.current) {
        toast.error('Vui lòng vẽ chữ ký vào khung!')
        return
      }
      signatureDataUrl = canvasRef.current.toDataURL('image/png')
    } else {
      if (!uploadedUrl) {
        toast.error('Vui lòng tải lên ảnh chữ ký!')
        return
      }
      signatureDataUrl = uploadedUrl
    }

    const newPreset: LeaderPresetSignature = {
      id: `sig-${Date.now()}`,
      name: name.trim(),
      roleTitle: roleTitle.trim() || 'Lãnh đạo Khoa',
      signatureDataUrl,
    }

    addPresetSignature(newPreset)
    toast.success(`Đã thêm mẫu chữ ký cho ${name}!`)

    // Reset & Close
    setName('')
    setRoleTitle('Phó Trưởng Khoa')
    setUploadedUrl('')
    handleClearCanvas()
    setIsDialogOpen(false)
  }

  return (
    <div className='space-y-8'>
      {/* Header */}
      <div className='flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800'>
        <div className='flex items-center gap-3'>
          <Link
            to='/giao-ban'
            className='w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 transition-colors shadow-xs'
          >
            <ArrowLeft className='w-4 h-4' />
          </Link>
          <div>
            <h1 className='text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white'>
              Cài Đặt Chữ Ký Lãnh Đạo Khoa
            </h1>
            <p className='text-xs text-slate-500 font-medium mt-0.5'>
              Quản lý mẫu chữ ký điện tử để ký nhanh biên bản giao ban
            </p>
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className='h-10 px-4 rounded-xl font-bold bg-teal-700 hover:bg-teal-800 text-white gap-2 shadow-xs'>
              <Plus className='w-4 h-4' />
              <span>Thêm Chữ Ký Mẫu</span>
            </Button>
          </DialogTrigger>
          <DialogContent className='max-w-md rounded-2xl'>
            <DialogHeader>
              <DialogTitle className='text-base font-bold'>Thêm Chữ Ký Mẫu Mới</DialogTitle>
              <DialogDescription className='text-xs'>
                Cấu hình thông tin Lãnh đạo khoa và chữ ký để dùng lại nhiều lần.
              </DialogDescription>
            </DialogHeader>

            <div className='space-y-4 py-2'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>Họ tên & Học hàm/Học vị</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder='Ví dụ: BSCKI. Hoàng Văn D'
                  className='h-10 text-xs rounded-xl'
                />
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>Chức danh trong khoa</Label>
                <Input
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder='Trưởng Khoa / Phó Trưởng Khoa / Điều dưỡng trưởng'
                  className='h-10 text-xs rounded-xl'
                />
              </div>

              <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as typeof activeTab)}
                className='space-y-3'
              >
                <TabsList className='grid grid-cols-2 rounded-xl p-1 bg-slate-100 dark:bg-slate-800'>
                  <TabsTrigger value='draw' className='gap-1.5 text-xs rounded-lg py-1.5'>
                    <PenTool className='w-3.5 h-3.5' /> Vẽ trực tiếp
                  </TabsTrigger>
                  <TabsTrigger value='upload' className='gap-1.5 text-xs rounded-lg py-1.5'>
                    <Upload className='w-3.5 h-3.5' /> Tải file ảnh
                  </TabsTrigger>
                </TabsList>

                <TabsContent value='draw' className='space-y-2 mt-2'>
                  <div className='flex justify-between items-center text-xs text-slate-500'>
                    <span>Vẽ chữ ký:</span>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      onClick={handleClearCanvas}
                      className='h-6 text-xs gap-1'
                    >
                      <RotateCcw className='w-3 h-3' /> Vẽ lại
                    </Button>
                  </div>
                  <div className='border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-2 flex justify-center bg-white dark:bg-slate-950'>
                    <canvas
                      ref={canvasRef}
                      width={380}
                      height={140}
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                      className='cursor-crosshair w-full h-32 rounded-lg bg-slate-50/20'
                    />
                  </div>
                </TabsContent>

                <TabsContent value='upload' className='space-y-3 mt-2'>
                  <div className='border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 text-center'>
                    <Upload className='w-8 h-8 text-slate-400 mx-auto mb-2' />
                    <span className='text-xs text-slate-600 dark:text-slate-400 block font-medium'>
                      Chọn file ảnh chữ ký từ máy
                    </span>
                    <label className='mt-2 inline-block'>
                      <input
                        type='file'
                        accept='image/*'
                        onChange={handleFileUpload}
                        className='hidden'
                      />
                      <Button type='button' variant='outline' size='sm' asChild className='text-xs rounded-xl'>
                        <span>Chọn tệp</span>
                      </Button>
                    </label>
                  </div>
                  {uploadedUrl && (
                    <div className='p-3 border rounded-xl flex justify-center bg-white dark:bg-slate-900'>
                      <img src={uploadedUrl} alt='Chữ ký' className='max-h-20 object-contain' />
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>

            <DialogFooter>
              <Button variant='outline' size='sm' onClick={() => setIsDialogOpen(false)} className='rounded-xl'>
                Hủy
              </Button>
              <Button
                size='sm'
                onClick={handleCreatePreset}
                className='bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl'
              >
                Lưu chữ ký mẫu
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Preset Cards */}
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        {presetSignatures.map((preset) => (
          <div
            key={preset.id}
            className='rounded-3xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 shadow-sm space-y-4 flex flex-col justify-between'
          >
            <div className='flex items-start justify-between gap-3'>
              <div>
                <span className='px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800'>
                  {preset.roleTitle}
                </span>
                <div className='text-base font-bold text-slate-900 dark:text-white mt-1.5 flex items-center gap-1.5'>
                  <UserCheck className='w-4 h-4 text-teal-600' />
                  {preset.name}
                </div>
              </div>
              {presetSignatures.length > 1 && (
                <Button
                  variant='ghost'
                  size='icon'
                  onClick={() => {
                    removePresetSignature(preset.id)
                    toast.success(`Đã xóa chữ ký mẫu của ${preset.name}`)
                  }}
                  className='h-8 w-8 text-slate-400 hover:text-rose-600 rounded-xl'
                  title='Xóa chữ ký này'
                >
                  <Trash2 className='w-4 h-4' />
                </Button>
              )}
            </div>

            <div className='flex h-28 items-center justify-center rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950'>
              <img
                src={preset.signatureDataUrl}
                alt={preset.name}
                className='max-h-full max-w-full object-contain'
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
