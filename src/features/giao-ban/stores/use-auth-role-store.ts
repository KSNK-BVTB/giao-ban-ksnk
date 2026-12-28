import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export const LEADER_PASSCODE = 'bvtb@40011'
export const LEADER_ROLE_STORAGE_KEY = 'bvtb_ksnk_role_state'

/** Tự động khóa quyền Lãnh đạo sau 30 phút không thao tác */
export const LEADER_IDLE_TIMEOUT_MS = 30 * 60 * 1000
/** Cảnh báo trước khi tự động khóa 1 phút */
export const LEADER_WARNING_BEFORE_MS = 60 * 1000

// Dọn sạch trạng thái mở khóa cũ từng lưu vĩnh viễn trong localStorage
if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem(LEADER_ROLE_STORAGE_KEY)
  } catch {
    // Bỏ qua nếu trình duyệt chặn truy cập storage
  }
}

interface AuthRoleState {
  isLeaderUnlocked: boolean
  unlockedAt: string | null
  lastActivityAt: number | null
  unlockLeader: (pin: string) => boolean
  lockLeader: () => void
  touchActivity: (now?: number) => void
  getRemainingMs: (now?: number) => number
  isSessionExpired: (now?: number) => boolean
}

export const useAuthRoleStore = create<AuthRoleState>()(
  persist(
    (set, get) => ({
      isLeaderUnlocked: false,
      unlockedAt: null,
      lastActivityAt: null,

      unlockLeader: (pin: string) => {
        if (pin.trim() === LEADER_PASSCODE) {
          const now = Date.now()
          set({
            isLeaderUnlocked: true,
            unlockedAt: new Date(now).toISOString(),
            lastActivityAt: now,
          })
          return true
        }
        return false
      },

      lockLeader: () => {
        set({
          isLeaderUnlocked: false,
          unlockedAt: null,
          lastActivityAt: null,
        })
      },

      touchActivity: (now?: number) => {
        if (!get().isLeaderUnlocked) return
        set({ lastActivityAt: now ?? Date.now() })
      },

      getRemainingMs: (now?: number) => {
        const { isLeaderUnlocked, lastActivityAt } = get()
        if (!isLeaderUnlocked || !lastActivityAt) return 0
        const elapsed = (now ?? Date.now()) - lastActivityAt
        return Math.max(0, LEADER_IDLE_TIMEOUT_MS - elapsed)
      },

      isSessionExpired: (now?: number) => {
        const { isLeaderUnlocked, lastActivityAt } = get()
        if (!isLeaderUnlocked) return false
        if (!lastActivityAt) return true
        return (now ?? Date.now()) - lastActivityAt >= LEADER_IDLE_TIMEOUT_MS
      },
    }),
    {
      name: LEADER_ROLE_STORAGE_KEY,
      storage: createJSONStorage(() => sessionStorage),
      onRehydrateStorage: () => (state) => {
        if (state && state.isLeaderUnlocked && state.isSessionExpired()) {
          state.lockLeader()
        }
      },
    }
  )
)
