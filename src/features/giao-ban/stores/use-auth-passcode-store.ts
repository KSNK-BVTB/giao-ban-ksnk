import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const DEPARTMENT_PASSCODE = 'bvtb@40011'

interface AuthPasscodeState {
  isAuthenticated: boolean
  lastAuthenticatedAt: string | null
  login: (passcode: string) => boolean
  logout: () => void
}

export const useAuthPasscodeStore = create<AuthPasscodeState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      lastAuthenticatedAt: null,
      login: (passcode: string) => {
        if (passcode.trim() === DEPARTMENT_PASSCODE) {
          set({
            isAuthenticated: true,
            lastAuthenticatedAt: new Date().toISOString(),
          })
          return true
        }
        return false
      },
      logout: () => {
        set({
          isAuthenticated: false,
          lastAuthenticatedAt: null,
        })
      },
    }),
    {
      name: 'bvtb_ksnk_auth_passcode',
    }
  )
)
