import { useState, useCallback, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { Message, User } from '../lib/database.types'

interface MessageWithUsers extends Message {
  from_user: User
  to_user: User
}

export function useMessages(itemId: string, currentUserId: string) {
  const [messages, setMessages] = useState<MessageWithUsers[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchMessages = useCallback(async () => {
    if (!itemId || !currentUserId) return

    setLoading(true)
    setError(null)

    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          from_user:from_user_id(*),
          to_user:to_user_id(*)
        `)
        .eq('item_id', itemId)
        .or(`from_user_id.eq.${currentUserId},to_user_id.eq.${currentUserId}`)
        .order('created_at', { ascending: true })

      if (error) throw error

      setMessages((data || []) as MessageWithUsers[])
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch messages'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [itemId, currentUserId])

  useEffect(() => {
    fetchMessages()

    // Subscribe to new messages
    const channel = supabase
      .channel(`messages:${itemId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `item_id=eq.${itemId}`
        },
        async (payload) => {
          // Fetch the complete message with user info
          const { data } = await supabase
            .from('messages')
            .select(`
              *,
              from_user:from_user_id(*),
              to_user:to_user_id(*)
            `)
            .eq('id', payload.new.id)
            .single()

          if (data) {
            // Avoid duplicates (in case we already added it locally)
            setMessages(prev => {
              if (prev.some(m => m.id === data.id)) return prev
              return [...prev, data as MessageWithUsers]
            })
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [itemId, currentUserId, fetchMessages])

  const sendMessage = useCallback(async (toUserId: string, text: string) => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          item_id: itemId,
          from_user_id: currentUserId,
          to_user_id: toUserId,
          text
        })
        .select(`
          *,
          from_user:from_user_id(*),
          to_user:to_user_id(*)
        `)
        .single()

      if (error) throw error

      // Add message to local state immediately
      if (data) {
        setMessages(prev => [...prev, data as MessageWithUsers])
      }

      return data as MessageWithUsers
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send message'
      setError(message)
      console.error('Send message error:', error)
      throw error
    }
  }, [itemId, currentUserId])

  return {
    messages,
    loading,
    error,
    sendMessage,
    refetch: fetchMessages
  }
}
