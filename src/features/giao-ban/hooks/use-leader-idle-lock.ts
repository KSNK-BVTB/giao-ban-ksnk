import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import {
  LEADER_IDLE_TIMEOUT_MS,
  LEADER_WARNING_BEFORE_MS,
  useAuthRoleStore,
} from '../stores/use-auth-role-store'

type BeforeAutoLockCallback = () => void

const beforeAutoLockCallbacks = new Set<BeforeAutoLockCallback>()

/**
 * Đăng ký callback chạy ngay trước khi khóa quyền Lãnh đạo
 * (tự động sau 30 phút hoặc khóa thủ công — ví dụ lưu tạm bản nháp đang gõ dở).
 */
export function registerBeforeAutoLock(cb: BeforeAutoLockCallback): () => void {
  beforeAutoLockCallbacks.add(cb)
  return () => {
    beforeAutoLockCallbacks.delete(cb)
  }
}

export function runBeforeAutoLockHooks(): void {
  for (const cb of beforeAutoLockCallbacks) {
    try {
      cb()
    } catch {
      // Không để lỗi callback chặn việc khóa quyền
    }
  }
}

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'touchstart', 'scroll'] as const
const ACTIVITY_THROTTLE_MS = 5000
const CHECK_INTERVAL_MS = 5000
const WARNING_TOAST_ID = 'leader-idle-warning'

/**
 * Định dạng thời gian còn lại thành nhãn ngắn gọn cho Header (ví dụ: "29p", "1p 20s", "45s").
 */
export function formatRemainingTime(ms: number): string {
  const safeMs = Math.max(0, ms)
  const totalSeconds = Math.ceil(safeMs / 1000)
  if (totalSeconds >= 120) {
    return `${Math.ceil(totalSeconds / 60)}p`
  }
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  if (minutes > 0) {
    return `${minutes}p ${String(seconds).padStart(2, '0')}s`
  }
  return `${seconds}s`
}

interface UseLeaderIdleLockReturn {
  remainingMs: number
  isWarning: boolean
  extendSession: () => void
}

export function useLeaderIdleLock(): UseLeaderIdleLockReturn {
  const isLeaderUnlocked = useAuthRoleStore((s) => s.isLeaderUnlocked)
  const lastActivityAt = useAuthRoleStore((s) => s.lastActivityAt)
  const touchActivity = useAuthRoleStore((s) => s.touchActivity)
  const lockLeader = useAuthRoleStore((s) => s.lockLeader)

  const [tickRemainingMs, setTickRemainingMs] = useState<number>(() =>
    useAuthRoleStore.getState().getRemainingMs()
  )
  const lastTouchRef = useRef<number>(0)
  const hasWarnedRef = useRef<boolean>(false)

  const effectiveRemainingMs = isLeaderUnlocked && lastActivityAt ? tickRemainingMs : 0
  const isNearExpiry =
    isLeaderUnlocked &&
    effectiveRemainingMs > 0 &&
    effectiveRemainingMs <= LEADER_WARNING_BEFORE_MS * 2

  const extendSession = () => {
    const now = Date.now()
    lastTouchRef.current = now
    hasWarnedRef.current = false
    toast.dismiss(WARNING_TOAST_ID)
    touchActivity(now)
    setTickRemainingMs(LEADER_IDLE_TIMEOUT_MS)
  }

  useEffect(() => {
    if (!isLeaderUnlocked) {
      hasWarnedRef.current = false
      lastTouchRef.current = 0
      toast.dismiss(WARNING_TOAST_ID)
      return
    }

    const performAutoLock = () => {
      hasWarnedRef.current = false
      lastTouchRef.current = 0
      toast.dismiss(WARNING_TOAST_ID)
      runBeforeAutoLockHooks()
      lockLeader()
      toast.info('Đã tự động khóa quyền Lãnh đạo sau 30 phút không thao tác.')
    }

    const checkExpiry = () => {
      const state = useAuthRoleStore.getState()
      if (!state.isLeaderUnlocked) return

      const remaining = state.getRemainingMs()
      setTickRemainingMs(remaining)

      if (remaining <= 0) {
        performAutoLock()
        return
      }

      if (remaining <= LEADER_WARNING_BEFORE_MS) {
        if (!hasWarnedRef.current) {
          hasWarnedRef.current = true
          toast.warning('Quyền Lãnh đạo sắp tự khóa trong 1 phút do không thao tác.', {
            id: WARNING_TOAST_ID,
            duration: 60000,
            action: {
              label: 'Gia hạn 30 phút',
              onClick: () => {
                const now = Date.now()
                lastTouchRef.current = now
                hasWarnedRef.current = false
                useAuthRoleStore.getState().touchActivity(now)
                setTickRemainingMs(LEADER_IDLE_TIMEOUT_MS)
                toast.success('Đã gia hạn phiên Lãnh đạo thêm 30 phút.')
              },
            },
          })
        }
      } else if (hasWarnedRef.current) {
        hasWarnedRef.current = false
        toast.dismiss(WARNING_TOAST_ID)
      }
    }

    const handleActivity = () => {
      const now = Date.now()
      if (now - lastTouchRef.current < ACTIVITY_THROTTLE_MS) return
      lastTouchRef.current = now

      const state = useAuthRoleStore.getState()
      if (!state.isLeaderUnlocked) return

      // Nếu đã quá hạn trước khi người dùng chạm vào máy (ví dụ máy ngủ dậy), khóa ngay
      if (state.isSessionExpired(now)) {
        performAutoLock()
        return
      }

      state.touchActivity(now)
      setTickRemainingMs(LEADER_IDLE_TIMEOUT_MS)
      if (hasWarnedRef.current) {
        hasWarnedRef.current = false
        toast.dismiss(WARNING_TOAST_ID)
      }
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkExpiry()
      }
    }

    const initialTimer = window.setTimeout(checkExpiry, 0)

    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, handleActivity, { passive: true })
    }
    document.addEventListener('visibilitychange', handleVisibilityOrFocus)
    window.addEventListener('focus', handleVisibilityOrFocus)

    const timer = window.setInterval(
      checkExpiry,
      isNearExpiry ? 1000 : CHECK_INTERVAL_MS
    )

    return () => {
      window.clearTimeout(initialTimer)
      window.clearInterval(timer)
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, handleActivity)
      }
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
      window.removeEventListener('focus', handleVisibilityOrFocus)
    }
  }, [isLeaderUnlocked, lockLeader, isNearExpiry])

  return {
    remainingMs: effectiveRemainingMs,
    isWarning: isNearExpiry,
    extendSession,
  }
}
