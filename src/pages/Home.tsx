import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthContext } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

const demoBubbles = [
  { side: 'left', image: '/assets/poop.png', text: 'doggo, diarrhea. steam cleaner anyone??' },
  { side: 'right', image: '/assets/vomit.png', text: 'ugh, borrow mine.' },
  { side: 'left', image: '/assets/ladder.png', text: 'light bulb, help no ladders' },
  { side: 'right', image: '/assets/hello.png', text: 'Fear not, i have one!' },
]

export default function Home() {
  const [query, setQuery] = useState('')
  const [unreadCount, setUnreadCount] = useState(0)
  const navigate = useNavigate()
  const { user } = useAuthContext()

  useEffect(() => {
    if (!user) return

    const fetchUnreadCount = async () => {
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('to_user_id', user.id)

      setUnreadCount(count || 0)
    }

    fetchUnreadCount()

    const channel = supabase
      .channel('unread-messages-home')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `to_user_id=eq.${user.id}`
        },
        () => {
          fetchUnreadCount()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      navigate(`/map?q=${encodeURIComponent(query.trim())}`)
    }
  }

  const handleMyStash = () => {
    navigate('/my-stuff')
  }

  return (
    <div className="screen" style={{ padding: '16px 24px', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
      {/* Perspective grid background */}
      <div style={{
        position: 'fixed',
        top: '45%',
        left: 0,
        right: 0,
        height: '100%',
        background: `
          repeating-linear-gradient(
            to bottom,
            rgba(200, 200, 190, 0.4) 0px,
            rgba(200, 200, 190, 0.4) 1px,
            transparent 1px,
            transparent 35px
          )
        `,
        transform: 'perspective(500px) rotateX(60deg)',
        transformOrigin: 'center top',
        pointerEvents: 'none'
      }}>
        {/* Vertical lines */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: `
            repeating-linear-gradient(
              90deg,
              rgba(200, 200, 190, 0.4) 0px,
              rgba(200, 200, 190, 0.4) 1px,
              transparent 1px,
              transparent 80px
            )
          `
        }} />
        {/* Fade to horizon */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to bottom, #FAF9F6 0%, transparent 40%)',
          pointerEvents: 'none'
        }} />
      </div>

      {/* Header */}
      <div style={{ marginBottom: '24px', textAlign: 'center', position: 'relative', zIndex: 1 }}>
        <span className="serif" style={{ fontSize: '18px', fontWeight: '400' }}>Stash</span>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'relative', zIndex: 1 }}>
        <h1 className="title serif" style={{
          fontSize: '32px',
          textAlign: 'center',
          marginBottom: '24px',
          fontWeight: '400'
        }}>
          What are you<br />looking for?
        </h1>

        <form onSubmit={handleSearch} className="search-container" style={{ marginBottom: '32px', background: 'white' }}>
          <input
            type="text"
            placeholder="ie. ladder, hammer.."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="search-button">
            Search
          </button>
        </form>

        {/* Demo bubbles */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '0 8px', maxWidth: '480px', margin: '0 auto', width: '100%' }}>
          {demoBubbles.map((bubble, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                justifyContent: bubble.side === 'left' ? 'flex-start' : 'flex-end'
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 16px',
                background: bubble.side === 'left' ? '#F4F3ED' : 'white',
                borderRadius: '100px',
                maxWidth: '85%'
              }}>
                <img
                  src={bubble.image}
                  alt=""
                  style={{ width: '28px', height: '28px' }}
                />
                <span style={{ fontSize: '14px' }}>{bubble.text}</span>
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingRight: '8px' }}>
            <div style={{ display: 'flex', gap: '4px' }}>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ccc' }} />
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ccc' }} />
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ccc' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom button - only show if user is logged in */}
      {user && (
        <div className="bottom-button-container">
          <button className="bottom-button" onClick={handleMyStash} style={{ position: 'relative' }}>
            My Stash
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '-6px',
                right: '-6px',
                background: '#4ade80',
                color: 'white',
                fontSize: '12px',
                fontWeight: '600',
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
