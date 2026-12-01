import React, { useState } from 'react'
import { KeyRound, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { useAuthRoleStore } from '../stores/use-auth-role-store'

interface LeaderUnlockDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function LeaderUnlockDialog({ open, onOpenChange }: LeaderUnlockDialogProps) {
  const { unlockLeader } = useAuthRoleStore()
  const [pin, setPin] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!pin.trim()) {
      setError(true)
      return
    }

    const success = unlockLeader(pin)
    if (success) {
      toast.success('Đã mở khóa quyền Lãnh đạo Khoa thành công!')
      setPin('')
      setError(false)
      onOpenChange(false)
    } else {
      setError(true)
      toast.error('Mã PIN không chính xác! Vui lòng kiểm tra lại.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <div className='mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300 border border-teal-200 dark:border-teal-800'>
            <ShieldCheck className='h-6 w-6' />
          </div>
          <DialogTitle className='text-center text-lg font-bold'>
            Mở Khóa Quyền Lãnh Đạo
          </DialogTitle>
          <DialogDescription className='text-center text-xs text-slate-500'>
            Nhập mã PIN Lãnh đạo để điều hành giao ban, xem lịch sử các tuần, ký duyệt và xuất file Word.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className='space-y-4 py-2'>
          <div className='space-y-2'>
            <div className='relative'>
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder='Nhập mã PIN lãnh đạo...'
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value)
                  if (error) setError(false)
                }}
                autoFocus
                className={`h-11 pr-10 text-sm font-medium ${
                  error ? 'border-rose-500 focus-visible:ring-rose-400' : ''
                }`}
              />
              <button
                type='button'
                onClick={() => setShowPassword(!showPassword)}
                className='absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
              >
                {showPassword ? <EyeOff className='h-4 w-4' /> : <Eye className='h-4 w-4' />}
              </button>
            </div>
            {error && (
              <p className='text-xs font-medium text-rose-600 dark:text-rose-400'>
                Mã PIN không đúng. Vui lòng thử lại.
              </p>
            )}
          </div>

          <DialogFooter className='flex gap-2 sm:justify-end'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => {
                setPin('')
                setError(false)
                onOpenChange(false)
              }}
            >
              Hủy
            </Button>
            <Button
              type='submit'
              size='sm'
              className='bg-teal-700 hover:bg-teal-800 text-white font-semibold gap-1.5'
            >
              <KeyRound className='h-4 w-4' />
              <span>Xác nhận mở khóa</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
