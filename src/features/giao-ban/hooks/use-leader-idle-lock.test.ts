import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from 'vitest-browser-react'
import {
  LEADER_IDLE_TIMEOUT_MS,
  LEADER_PASSCODE,
  LEADER_ROLE_STORAGE_KEY,
  useAuthRoleStore,
} from '../stores/use-auth-role-store'
import {
  formatRemainingTime,
  registerBeforeAutoLock,
  useLeaderIdleLock,
} from './use-leader-idle-lock'

describe('useAuthRoleStore & useLeaderIdleLock', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    sessionStorage.clear()
    localStorage.clear()
    useAuthRoleStore.getState().lockLeader()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('persists leader state in sessionStorage and not localStorage', () => {
    const ok = useAuthRoleStore.getState().unlockLeader(LEADER_PASSCODE)
    expect(ok).toBe(true)
    expect(sessionStorage.getItem(LEADER_ROLE_STORAGE_KEY)).not.toBeNull()
    expect(localStorage.getItem(LEADER_ROLE_STORAGE_KEY)).toBeNull()
  })

  it('rejects wrong PIN and remains locked', () => {
    const ok = useAuthRoleStore.getState().unlockLeader('wrong-pin')
    expect(ok).toBe(false)
    expect(useAuthRoleStore.getState().isLeaderUnlocked).toBe(false)
  })

  it('auto-locks after 30 minutes of inactivity and runs before-lock callbacks', async () => {
    const onBeforeLock = vi.fn()
    const unregister = registerBeforeAutoLock(onBeforeLock)

    useAuthRoleStore.getState().unlockLeader(LEADER_PASSCODE)
    const { result } = await renderHook(() => useLeaderIdleLock())

    expect(useAuthRoleStore.getState().isLeaderUnlocked).toBe(true)
    expect(result.current.isWarning).toBe(false)

    // Tiến tới 29 phút -> vào vùng cảnh báo
    await vi.advanceTimersByTimeAsync(29 * 60 * 1000)
    expect(useAuthRoleStore.getState().isLeaderUnlocked).toBe(true)
    expect(result.current.isWarning).toBe(true)

    // Tiến thêm 1 phút nữa -> tự khóa và gọi callback lưu tạm
    await vi.advanceTimersByTimeAsync(60 * 1000 + 5000)
    expect(onBeforeLock).toHaveBeenCalledTimes(1)
    expect(useAuthRoleStore.getState().isLeaderUnlocked).toBe(false)

    unregister()
  })

  it('extends session when user interacts before expiry', async () => {
    useAuthRoleStore.getState().unlockLeader(LEADER_PASSCODE)
    const { result, act } = await renderHook(() => useLeaderIdleLock())

    await vi.advanceTimersByTimeAsync(20 * 60 * 1000)
    expect(useAuthRoleStore.getState().getRemainingMs()).toBeLessThan(
      LEADER_IDLE_TIMEOUT_MS - 19 * 60 * 1000
    )

    await act(() => {
      result.current.extendSession()
    })

    expect(useAuthRoleStore.getState().isLeaderUnlocked).toBe(true)
    expect(useAuthRoleStore.getState().getRemainingMs()).toBeGreaterThan(
      LEADER_IDLE_TIMEOUT_MS - 1000
    )
  })

  it('locks immediately on visibilitychange after sleeping past timeout', async () => {
    const start = Date.now()
    useAuthRoleStore.getState().unlockLeader(LEADER_PASSCODE)
    await renderHook(() => useLeaderIdleLock())

    vi.setSystemTime(start + LEADER_IDLE_TIMEOUT_MS + 10_000)
    document.dispatchEvent(new Event('visibilitychange'))

    expect(useAuthRoleStore.getState().isLeaderUnlocked).toBe(false)
  })

  it('formats remaining time cleanly', () => {
    expect(formatRemainingTime(30 * 60 * 1000)).toBe('30p')
    expect(formatRemainingTime(125 * 1000)).toBe('3p')
    expect(formatRemainingTime(90 * 1000)).toBe('1p 30s')
    expect(formatRemainingTime(45 * 1000)).toBe('45s')
    expect(formatRemainingTime(0)).toBe('0s')
  })
})
