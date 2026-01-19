import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Item, ItemWithOwner, User } from '../lib/database.types'

export function useItems() {
  const [items, setItems] = useState<ItemWithOwner[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const searchItems = useCallback(async (query: string) => {
    setLoading(true)
    setError(null)

    try {
      const { data, error } = await supabase
        .from('items')
        .select(`
          *,
          owner:user_id(*)
        `)
        .ilike('name', `%${query}%`)
        .order('created_at', { ascending: false })

      console.log('Supabase query result:', { data, error })
      if (error) throw error

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const itemsWithOwners = (data || []).map((item: any) => ({
        ...item,
        owner: item.owner as User
      })) as ItemWithOwner[]

      setItems(itemsWithOwners)
      return itemsWithOwners
    } catch (error) {
      console.error('Search error:', error)
      const message = error instanceof Error ? error.message : 'Failed to search items'
      setError(message)
      return []
    } finally {
      setLoading(false)
    }
  }, [])

  const getUserItems = useCallback(async (userId: string) => {
    setLoading(true)
    setError(null)

    try {
      const { data, error } = await supabase
        .from('items')
        .select(`
          *,
          owner:user_id(*),
          borrower:borrowed_by_user_id(*)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw error

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const itemsWithOwners = (data || []).map((item: any) => ({
        ...item,
        owner: item.owner as User,
        borrower: item.borrower as User | null
      }))

      return itemsWithOwners
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to get items'
      setError(message)
      return []
    } finally {
      setLoading(false)
    }
  }, [])

  const addItem = useCallback(async (userId: string, name: string, details?: string) => {
    try {
      const { data, error } = await supabase
        .from('items')
        .insert({
          user_id: userId,
          name,
          details: details || null,
          available: true
        })
        .select()
        .single()

      if (error) throw error
      return data as Item
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to add item'
      setError(message)
      throw error
    }
  }, [])

  const updateItem = useCallback(async (itemId: string, updates: Partial<Item>) => {
    try {
      const { data, error } = await supabase
        .from('items')
        .update(updates)
        .eq('id', itemId)
        .select()
        .single()

      if (error) throw error
      return data as Item
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update item'
      setError(message)
      throw error
    }
  }, [])

  const deleteItem = useCallback(async (itemId: string) => {
    try {
      const { error } = await supabase
        .from('items')
        .delete()
        .eq('id', itemId)

      if (error) throw error
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete item'
      setError(message)
      throw error
    }
  }, [])

  const markAsLent = useCallback(async (itemId: string, borrowerId: string) => {
    return updateItem(itemId, {
      available: false,
      borrowed_by_user_id: borrowerId
    })
  }, [updateItem])

  const markAsReturned = useCallback(async (itemId: string) => {
    return updateItem(itemId, {
      available: true,
      borrowed_by_user_id: null
    })
  }, [updateItem])

  return {
    items,
    loading,
    error,
    searchItems,
    getUserItems,
    addItem,
    updateItem,
    deleteItem,
    markAsLent,
    markAsReturned
  }
}
