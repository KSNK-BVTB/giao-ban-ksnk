import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const LEADER_PASSCODE = 'bvtb@40011'

interface AuthRoleState {
  isLeaderUnlocked: boolean
  unlockedAt: string | null
  unlockLeader: (pin: string) => boolean
  lockLeader: () => void
}

export const useAuthRoleStore = create<AuthRoleState>()(
  persist(
    (set) => ({
      isLeaderUnlocked: false,
      unlockedAt: null,
      unlockLeader: (pin: string) => {
        if (pin.trim() === LEADER_PASSCODE) {
          set({
            isLeaderUnlocked: true,
            unlockedAt: new Date().toISOString(),
          })
          return true
        }
        return false
      },
      lockLeader: () => {
        set({
          isLeaderUnlocked: false,
          unlockedAt: null,
        })
      },
    }),
    {
      name: 'bvtb_ksnk_role_state',
    }
  )
)
