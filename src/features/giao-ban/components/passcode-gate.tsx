import React, { useState } from 'react'
import {
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  Activity,
  ArrowRight,
  AlertCircle,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useAuthPasscodeStore } from '../stores/use-auth-passcode-store'

interface PasscodeGateProps {
  children: React.ReactNode
}

export function PasscodeGate({ children }: PasscodeGateProps) {
  const { isAuthenticated, login } = useAuthPasscodeStore()
  const [passcode, setPasscode] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (isAuthenticated) {
    return <>{children}</>
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(false)

    setTimeout(() => {
      const success = login(passcode)
      if (!success) {
        setError(true)
      }
      setIsSubmitting(false)
    }, 200)
  }

  return (
    <div className='flex min-h-screen w-full items-center justify-center bg-slate-50/70 p-4 dark:bg-slate-950'>
      <div className='w-full max-w-md'>
        {/* Header thông tin y tế */}
        <div className='mb-6 text-center'>
          <div className='mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600/10 text-teal-700 shadow-sm dark:bg-teal-500/20 dark:text-teal-300'>
            <ShieldCheck className='h-8 w-8 stroke-[2.2]' />
          </div>
          <div className='inline-flex items-center gap-1.5 rounded-full bg-slate-200/60 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:bg-slate-800 dark:text-slate-300'>
            <Activity className='h-3.5 w-3.5 text-teal-600 dark:text-teal-400' />
            Bệnh viện - Khoa KSNK
          </div>
          <h1 className='mt-2.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white'>
            Sổ Giao Ban Hàng Tuần
          </h1>
          <p className='mt-1 text-xs text-slate-500 dark:text-slate-400'>
            Khoa Kiểm Soát Nhiễm Khuẩn • Hệ thống nội bộ
          </p>
        </div>

        {/* Card nhập mật khẩu bảo vệ */}
        <Card className='border-slate-200 shadow-lg shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none'>
          <CardHeader className='pb-4'>
            <CardTitle className='flex items-center gap-2 text-base font-semibold'>
              <Lock className='h-4 w-4 text-teal-600 dark:text-teal-400' />
              Mật mã bảo vệ khoa
            </CardTitle>
            <CardDescription className='text-xs'>
              Vui lòng nhập mật mã chung của Khoa KSNK để truy cập hệ thống sổ giao ban.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className='space-y-4'>
              <div className='space-y-2'>
                <div className='relative'>
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder='Nhập mật mã khoa...'
                    value={passcode}
                    onChange={(e) => {
                      setPasscode(e.target.value)
                      if (error) setError(false)
                    }}
                    autoFocus
                    className='h-11 pr-10 text-sm'
                  />
                  <button
                    type='button'
                    onClick={() => setShowPassword(!showPassword)}
                    className='absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                  >
                    {showPassword ? (
                      <EyeOff className='h-4 w-4' />
                    ) : (
                      <Eye className='h-4 w-4' />
                    )}
                  </button>
                </div>

                {error && (
                  <div className='flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400'>
                    <AlertCircle className='h-3.5 w-3.5 shrink-0' />
                    <span>Mật mã không chính xác. Vui lòng kiểm tra lại!</span>
                  </div>
                )}
              </div>

              <Button
                type='submit'
                disabled={!passcode.trim() || isSubmitting}
                className='h-11 w-full bg-teal-700 font-medium text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-700'
              >
                {isSubmitting ? (
                  'Đang xác thực...'
                ) : (
                  <>
                    Mở khóa Sổ Giao Ban
                    <ArrowRight className='ml-2 h-4 w-4' />
                  </>
                )}
              </Button>
            </form>

            <div className='mt-5 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-center text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400'>
              Hệ thống sẽ ghi nhớ phiên làm việc trên trình duyệt này.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
