import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import { useMessages } from '../hooks/useMessages'
import { useItems } from '../hooks/useItems'
import { supabase } from '../lib/supabase'
import type { User, Item } from '../lib/database.types'

export default function Chat() {
  const { itemId, userId } = useParams<{ itemId: string; userId: string }>()
  const navigate = useNavigate()
  const { user } = useAuthContext()
  const { messages, sendMessage, loading } = useMessages(itemId || '', user?.id || '')
  const { markAsLent } = useItems()

  const [otherUser, setOtherUser] = useState<User | null>(null)
  const [item, setItem] = useState<Item | null>(null)
  const [messageText, setMessageText] = useState('')
  const [sending, setSending] = useState(false)
  const [markAsReserved, setMarkAsReserved] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const isOwner = item?.user_id === user?.id
  const canReserve = isOwner && item?.available

  useEffect(() => {
    if (!user || !itemId || !userId) {
      navigate('/')
      return
    }

    // Fetch the other user
    const fetchOtherUser = async () => {
      const { data } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single()

      if (data) {
        setOtherUser(data as User)
      }
    }

    // Fetch the item
    const fetchItem = async () => {
      const { data } = await supabase
        .from('items')
        .select('*')
        .eq('id', itemId)
        .single()

      if (data) {
        setItem(data as Item)
      }
    }

    fetchOtherUser()
    fetchItem()
  }, [user, itemId, userId, navigate])

  useEffect(() => {
    // Set default message only for the requester (not the owner)
    if (otherUser && item && !messageText && messages.length === 0 && !isOwner) {
      setMessageText(
        `Hey ${otherUser.name}, can I borrow your ${item.name.toLowerCase()}? I'm ${user?.name} from ${user?.address}`
      )
    }
  }, [otherUser, item, user, messageText, messages.length, isOwner])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    if (!messageText.trim() || !userId || !user) {
      console.log('Cannot send:', { messageText: !!messageText.trim(), userId, user: !!user })
      return
    }
    if (sending) return

    setSending(true)
    console.log('Sending message to:', userId, 'text:', messageText.trim())
    try {
      // Send the text message first
      await sendMessage(userId, messageText.trim())

      // If marking as reserved, update item and send reservation message
      if (markAsReserved && item && canReserve) {
        try {
          await markAsLent(item.id, userId)
        } catch (e) {
          console.error('Failed to mark as lent:', e)
          alert('Failed to mark as reserved. Check RLS policies on items table.')
          return
        }
        await sendMessage(userId, `[RESERVED:${item.name}]`)
        setItem(prev => prev ? { ...prev, available: false, borrowed_by_user_id: userId } : null)
        setMarkAsReserved(false)
      }

      setMessageText('')
    } catch (error) {
      console.error('Failed to send message:', error)
      alert('Failed to send message: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setSending(false)
    }
  }

  const handleQuickReply = (text: string) => {
    setMessageText(prev => prev + (prev ? ' ' : '') + text)
  }

  if (loading && !otherUser) {
    return (
      <div className="screen">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="screen chat-screen">
      <div className="chat-card">
        <div className="chat-header">
          <button className="back-button" onClick={() => navigate(-1)}>
            ✕
          </button>
          <div className="chat-user">
            <div className="chat-avatar">
              {otherUser?.name.charAt(0).toUpperCase()}
            </div>
            <span className="chat-name">{otherUser?.name}</span>
          </div>
          <div style={{ width: '40px' }}></div>
        </div>

        <div className="chat-messages">
          {messages.map((msg) => {
            // Check if this is a reservation message
            const reservationMatch = msg.text.match(/^\[RESERVED:(.+)\]$/)
            if (reservationMatch) {
              const itemName = reservationMatch[1]
              return (
                <div
                  key={msg.id}
                  style={{
                    background: 'white',
                    borderRadius: '24px',
                    padding: '20px 24px',
                    marginBottom: '8px',
                    maxWidth: '70%',
                    boxShadow: '0 0 0 1px rgba(0,0,0,0.06)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                    <div style={{
                      width: '14px',
                      height: '14px',
                      borderRadius: '50%',
                      background: '#f4a0a0'
                    }} />
                    <span style={{ fontSize: '15px' }}>Reserved</span>
                  </div>
                  <div style={{
                    fontFamily: "'Libre Baskerville', Georgia, serif",
                    fontSize: '24px'
                  }}>
                    {itemName}
                  </div>
                </div>
              )
            }

            return (
              <div
                key={msg.id}
                className={`message ${msg.from_user_id === user?.id ? 'sent' : 'received'}`}
              >
                {msg.text}
              </div>
            )
          })}
          <div ref={messagesEndRef} />
        </div>

        {messages.length === 0 ? (
          <div className="chat-input-container">
            <div className="chat-input-label">YOUR MESSAGE</div>
            <textarea
              className="chat-input-text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Type a message..."
              style={{
                width: '100%',
                minHeight: '60px',
                border: 'none',
                outline: 'none',
                resize: 'none',
                fontFamily: 'inherit',
                fontSize: '16px',
                lineHeight: '1.5'
              }}
            />

            {canReserve ? (
              <div style={{ marginBottom: '20px' }}>
                <button
                  onClick={() => setMarkAsReserved(!markAsReserved)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '12px 20px',
                    borderRadius: '100px',
                    border: markAsReserved ? '2px solid #1a1a1a' : '1px solid #ddd',
                    background: 'white',
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  {markAsReserved && <span>✓</span>}
                  Mark as reserved
                </button>
              </div>
            ) : (
              <div className="quick-replies">
                <button className="quick-reply" onClick={() => handleQuickReply('Today')}>
                  Today
                </button>
                <button className="quick-reply" onClick={() => handleQuickReply('Tomorrow')}>
                  2morrow
                </button>
              </div>
            )}

            <button
              className="send-button"
              onClick={handleSend}
            >
              {sending ? 'Sending...' : 'Send'}
            </button>
          </div>
        ) : (
          <div style={{ padding: '16px' }}>
            <div style={{
              display: 'flex',
              gap: '12px',
              alignItems: 'center'
            }}>
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Type smtg"
                style={{
                  flex: 1,
                  padding: '16px 24px',
                  borderRadius: '100px',
                  border: 'none',
                  background: 'white',
                  fontSize: '16px',
                  outline: 'none'
                }}
              />
              {canReserve && (
                <button
                  onClick={() => setMarkAsReserved(!markAsReserved)}
                  style={{
                    padding: '12px 16px',
                    borderRadius: '100px',
                    border: markAsReserved ? '2px solid #1a1a1a' : '1px solid #ddd',
                    background: 'white',
                    fontSize: '13px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {markAsReserved ? '✓ Reserved' : 'Reserve'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
