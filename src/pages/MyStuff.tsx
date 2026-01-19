import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Trash2, Camera } from 'lucide-react'
import { useAuthContext } from '../context/AuthContext'
import { useItems } from '../hooks/useItems'
import { supabase } from '../lib/supabase'
import type { Item, User } from '../lib/database.types'

interface ItemWithOwner extends Item {
  owner?: User | null
  borrower?: User | null
}

interface Conversation {
  itemId: string
  itemName: string
  otherUserId: string
  otherUserName: string
  lastMessage: string
  lastMessageTime: string
  unread: boolean
}

type Tab = 'general' | 'messages' | 'stuff'

export default function MyStuff() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user, updateUser, signOut } = useAuthContext()
  const { getUserItems, deleteItem } = useItems()
  const [myItems, setMyItems] = useState<ItemWithOwner[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const tabFromUrl = searchParams.get('tab') as Tab | null
  const [activeTab, setActiveTab] = useState<Tab>(tabFromUrl || 'general')

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab)
    setSearchParams(tab === 'general' ? {} : { tab })
  }

  // Sync tab with URL when it changes (e.g., browser back button)
  useEffect(() => {
    const tab = searchParams.get('tab') as Tab | null
    if (tab && ['general', 'messages', 'stuff'].includes(tab)) {
      setActiveTab(tab)
    } else if (!tab) {
      setActiveTab('general')
    }
  }, [searchParams])

  // Editable fields
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!user) {
      navigate('/')
      return
    }

    setName(user.name)
    setAddress(user.address)
    setPhone(user.phone)
    setAvatarUrl(user.avatar_url)

    const loadData = async () => {
      // Load my items
      const userItems = await getUserItems(user.id)
      setMyItems(userItems)

      // Load conversations
      const { data: messages } = await supabase
        .from('messages')
        .select(`
          *,
          item:item_id(*),
          from_user:from_user_id(*),
          to_user:to_user_id(*)
        `)
        .or(`from_user_id.eq.${user.id},to_user_id.eq.${user.id}`)
        .order('created_at', { ascending: false })

      if (messages && messages.length > 0) {
        const convMap = new Map<string, Conversation>()

        messages.forEach((msg: {
          item_id: string
          from_user_id: string
          to_user_id: string
          text: string
          created_at: string
          item: Item
          from_user: User
          to_user: User
        }) => {
          const otherUserId = msg.from_user_id === user.id ? msg.to_user_id : msg.from_user_id
          const otherUser = msg.from_user_id === user.id ? msg.to_user : msg.from_user
          const key = `${msg.item_id}-${otherUserId}`

          if (!convMap.has(key)) {
            convMap.set(key, {
              itemId: msg.item_id,
              itemName: msg.item?.name || 'Unknown item',
              otherUserId,
              otherUserName: otherUser?.name || 'Unknown',
              lastMessage: msg.text,
              lastMessageTime: msg.created_at,
              unread: msg.to_user_id === user.id
            })
          }
        })

        setConversations(Array.from(convMap.values()))
      }

      // Fetch unread count
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('to_user_id', user.id)

      setUnreadCount(count || 0)

      setLoading(false)
    }

    loadData()
  }, [user, getUserItems, navigate])

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return

    setUploadingAvatar(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${user.id}-${Date.now()}.${fileExt}`
      const filePath = `avatars/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file)

      if (uploadError) throw uploadError

      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      const newAvatarUrl = data.publicUrl

      // Update user in database
      const { error: updateError } = await supabase
        .from('users')
        .update({ avatar_url: newAvatarUrl })
        .eq('id', user.id)

      if (updateError) throw updateError

      setAvatarUrl(newAvatarUrl)

      // Update local storage
      const updatedUser = { ...user, avatar_url: newAvatarUrl }
      localStorage.setItem('stash_user', JSON.stringify(updatedUser))
    } catch (error) {
      console.error('Failed to upload avatar:', error)
      alert('Failed to upload photo')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleSaveProfile = async () => {
    if (!user) return
    setSaving(true)
    try {
      await updateUser({ name, address, phone })
    } catch (error) {
      console.error('Failed to update profile:', error)
      alert('Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteItem = async (itemId: string) => {
    if (confirm('Remove this item?')) {
      await deleteItem(itemId)
      setMyItems(prev => prev.filter(item => item.id !== itemId))
    }
  }

  const handleDeleteAccount = async () => {
    if (!user) return
    const confirmed = confirm('Delete your account? This cannot be undone.')
    if (confirmed) {
      try {
        await supabase.from('items').delete().eq('user_id', user.id)
        await supabase.from('users').delete().eq('id', user.id)
        signOut()
        navigate('/')
      } catch (error) {
        console.error('Failed to delete account:', error)
        alert('Failed to delete account')
      }
    }
  }

  const hasChanges = user && (name !== user.name || address !== user.address || phone !== user.phone)

  if (loading) {
    return (
      <div className="screen">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="screen" style={{ background: '#FAF9F6', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '16px' }}>
        <button
          onClick={() => navigate('/')}
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: 'white',
            border: 'none',
            boxShadow: '0 0 0 1px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.06)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <ChevronLeft size={20} />
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 16px 120px' }}>
        {activeTab === 'general' && (
          <div>
            {/* Avatar */}
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '32px' }}>
              <div
                onClick={() => !uploadingAvatar && fileInputRef.current?.click()}
                style={{
                  width: '100px',
                  height: '100px',
                  borderRadius: '50%',
                  background: avatarUrl ? `url(${avatarUrl}) center/cover` : '#e8e4de',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                {!avatarUrl && (
                  <span style={{ fontSize: '32px', fontWeight: '500' }}>
                    {name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                  </span>
                )}
                {uploadingAvatar && (
                  <div style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'rgba(255,255,255,0.8)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <div className="spinner" style={{ width: '20px', height: '20px' }} />
                  </div>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                style={{ display: 'none' }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '13px', color: '#666', display: 'block', marginBottom: '8px' }}>
                Your name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '16px 20px',
                  border: '1px solid #e5e5e5',
                  borderRadius: '12px',
                  fontSize: '16px',
                  background: 'white'
                }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '13px', color: '#666', display: 'block', marginBottom: '8px' }}>
                Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                style={{
                  width: '100%',
                  padding: '16px 20px',
                  border: '1px solid #e5e5e5',
                  borderRadius: '12px',
                  fontSize: '16px',
                  background: 'white'
                }}
              />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ fontSize: '13px', color: '#666', display: 'block', marginBottom: '8px' }}>
                Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                style={{
                  width: '100%',
                  padding: '16px 20px',
                  border: '1px solid #e5e5e5',
                  borderRadius: '12px',
                  fontSize: '16px',
                  background: 'white'
                }}
              />
            </div>

            {hasChanges && (
              <button
                onClick={handleSaveProfile}
                style={{
                  width: '100%',
                  padding: '16px',
                  background: '#1a1a1a',
                  color: 'white',
                  border: 'none',
                  borderRadius: '100px',
                  fontSize: '16px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  marginBottom: '16px'
                }}
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            )}

            <button
              onClick={handleDeleteAccount}
              style={{
                width: '100%',
                padding: '16px',
                background: 'transparent',
                color: '#dc2626',
                border: '1px solid #fecaca',
                borderRadius: '100px',
                fontSize: '15px',
                cursor: 'pointer'
              }}
            >
              Delete profile
            </button>
          </div>
        )}

        {activeTab === 'messages' && (
          <div>
            {conversations.length === 0 ? (
              <p style={{ color: '#888', fontSize: '15px', textAlign: 'center', marginTop: '40px' }}>No messages yet</p>
            ) : (
              conversations.map((conv) => (
                <div
                  key={`${conv.itemId}-${conv.otherUserId}`}
                  onClick={() => navigate(`/chat/${conv.itemId}/${conv.otherUserId}`)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '16px 20px',
                    background: 'white',
                    borderRadius: '16px',
                    marginBottom: '12px',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    background: '#e8e4de',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '15px',
                    fontWeight: '500'
                  }}>
                    {conv.otherUserName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                  </div>
                  <div>
                    <div style={{ fontWeight: '500', fontSize: '16px' }}>{conv.otherUserName}</div>
                    <div style={{ fontSize: '14px', color: '#888' }}>Re: {conv.itemName}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'stuff' && (
          <div>
            {myItems.length === 0 ? (
              <p style={{ color: '#888', fontSize: '15px', textAlign: 'center', marginTop: '40px' }}>No items yet</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {myItems.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      background: 'white',
                      borderRadius: '16px',
                      padding: '20px 24px'
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '12px'
                    }}>
                      <div style={{
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        background: item.available ? '#4ade80' : '#f4a0a0'
                      }} />
                      <span style={{ fontSize: '14px' }}>
                        {item.available ? 'Available' : 'Reserved'}
                      </span>
                    </div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'space-between'
                    }}>
                      <div>
                        <div style={{
                          fontFamily: "'Libre Baskerville', Georgia, serif",
                          fontSize: '24px',
                          marginBottom: item.details ? '4px' : '0'
                        }}>
                          {item.name}
                        </div>
                        {item.details && (
                          <div style={{ fontSize: '14px', color: '#888' }}>{item.details}</div>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '4px'
                        }}
                      >
                        <Trash2 size={20} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '24px' }}>
              <button
                onClick={() => navigate('/add-stuff')}
                style={{
                  padding: '16px 28px',
                  background: '#1a1a1a',
                  color: 'white',
                  border: 'none',
                  borderRadius: '100px',
                  fontSize: '16px',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                + Add item
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tab Navigation */}
      <div style={{
        position: 'fixed',
        bottom: '24px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 32px)',
        maxWidth: '400px',
        background: '#F4F3ED',
        borderRadius: '100px',
        padding: '4px',
        display: 'flex',
        zIndex: 100
      }}>
        {(['general', 'messages', 'stuff'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => handleTabChange(tab)}
            style={{
              flex: 1,
              padding: '12px 8px',
              background: activeTab === tab ? 'white' : 'transparent',
              border: 'none',
              borderRadius: '100px',
              fontSize: '14px',
              color: activeTab === tab ? '#1a1a1a' : '#888',
              fontWeight: activeTab === tab ? '500' : '400',
              cursor: 'pointer',
              transition: 'all 0.2s',
              whiteSpace: 'nowrap',
              position: 'relative'
            }}
          >
            {tab === 'stuff' ? 'My stuff' : tab.charAt(0).toUpperCase() + tab.slice(1)}
            {tab === 'messages' && unreadCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '6px',
                right: '12px',
                background: '#4ade80',
                color: 'white',
                fontSize: '10px',
                fontWeight: '600',
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
