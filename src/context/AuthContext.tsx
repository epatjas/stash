import { createContext, useContext, ReactNode } from 'react'
import { useAuth } from '../hooks/useAuth'
import type { User } from '../lib/database.types'

interface AuthContextType {
  user: User | null
  loading: boolean
  error: string | null
  signUp: (phone: string, name: string, address: string, avatarUrl?: string) => Promise<User>
  signOut: () => void
  updateUser: (updates: Partial<Pick<User, 'name' | 'address' | 'phone'>>) => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const auth = useAuth()

  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuthContext() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider')
  }
  return context
}
