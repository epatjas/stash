import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { User } from '../lib/database.types'

interface AuthState {
  user: User | null
  loading: boolean
  error: string | null
}

async function geocodeAddress(address: string): Promise<{ lat: number; lng: number }> {
  // Use OpenStreetMap Nominatim API (free, no API key needed)
  const query = encodeURIComponent(`${address}, Helsinki, Finland`)
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`,
    { headers: { 'User-Agent': 'StashApp/1.0' } }
  )
  const data = await response.json()

  if (data && data.length > 0) {
    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon)
    }
  }

  // Fallback to Helsinki center if geocoding fails
  console.warn('Geocoding failed, using Helsinki center')
  return { lat: 60.1699, lng: 24.9384 }
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null
  })

  useEffect(() => {
    // Check for existing user in localStorage
    const storedUser = localStorage.getItem('stash_user')
    if (storedUser) {
      try {
        setState({ user: JSON.parse(storedUser), loading: false, error: null })
      } catch {
        localStorage.removeItem('stash_user')
        setState({ user: null, loading: false, error: null })
      }
    } else {
      setState(prev => ({ ...prev, loading: false }))
    }
  }, [])

  const signUp = useCallback(async (phone: string, name: string, address: string, avatarUrl?: string): Promise<User> => {
    setState(prev => ({ ...prev, loading: true, error: null }))

    try {
      // Geocode the address to get real coordinates
      const { lat, lng } = await geocodeAddress(address)

      const { data, error } = await supabase
        .from('users')
        .insert({
          phone,
          name,
          address,
          lat,
          lng,
          avatar_url: avatarUrl || null
        })
        .select()
        .single()

      if (error) throw error

      const userData = data as User
      localStorage.setItem('stash_user', JSON.stringify(userData))
      setState({ user: userData, loading: false, error: null })
      return userData
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to sign up'
      setState(prev => ({ ...prev, loading: false, error: message }))
      throw error
    }
  }, [])

  const signOut = useCallback(() => {
    localStorage.removeItem('stash_user')
    setState({ user: null, loading: false, error: null })
  }, [])

  const updateUser = useCallback(async (updates: Partial<Pick<User, 'name' | 'address' | 'phone'>>) => {
    if (!state.user) return

    try {
      let updateData: Record<string, unknown> = { ...updates }

      // Re-geocode if address changed
      if (updates.address && updates.address !== state.user.address) {
        const { lat, lng } = await geocodeAddress(updates.address)
        updateData = { ...updateData, lat, lng }
      }

      const { data, error } = await supabase
        .from('users')
        .update(updateData)
        .eq('id', state.user.id)
        .select()
        .single()

      if (error) throw error

      const updatedUser = data as User
      localStorage.setItem('stash_user', JSON.stringify(updatedUser))
      setState(prev => ({ ...prev, user: updatedUser }))
    } catch (error) {
      console.error('Failed to update user:', error)
      throw error
    }
  }, [state.user])

  return {
    user: state.user,
    loading: state.loading,
    error: state.error,
    signUp,
    signOut,
    updateUser
  }
}
