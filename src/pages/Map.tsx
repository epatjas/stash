import { useState, useEffect, useCallback, useRef } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useItems } from '../hooks/useItems'
import { useAuthContext } from '../context/AuthContext'
import ItemSheet from '../components/ItemSheet'
import SignupModal from '../components/SignupModal'
import type { ItemWithOwner } from '../lib/database.types'

export default function MapPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const query = searchParams.get('q') || ''
  const { user } = useAuthContext()
  const { items, searchItems, loading } = useItems()
  const [selectedItem, setSelectedItem] = useState<ItemWithOwner | null>(null)
  const [showSignup, setShowSignup] = useState(false)
  const [pendingAction, setPendingAction] = useState<'message' | null>(null)
  const [searchComplete, setSearchComplete] = useState(false)

  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const markersRef = useRef<maplibregl.Marker[]>([])

  // Default center: Helsinki (Punavuori area)
  const [center, setCenter] = useState<[number, number]>([24.9417, 60.1617])

  useEffect(() => {
    if (query) {
      setSearchComplete(false)
      searchItems(query).then(results => {
        console.log('Search results:', results)
        setSearchComplete(true)
        if (results.length > 0 && results[0].owner) {
          setCenter([results[0].owner.lng, results[0].owner.lat])
        }
      })
    }
  }, [query, searchItems])


  // Initialize map
  useEffect(() => {
    if (map.current || !mapContainer.current || items.length === 0) return

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: {
        version: 8,
        name: 'Stash Map',
        sources: {
          'carto': {
            type: 'raster',
            tiles: [
              'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
              'https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
              'https://c.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png'
            ],
            tileSize: 256,
            attribution: '&copy; OpenStreetMap &copy; CARTO'
          }
        },
        layers: [
          {
            id: 'carto-tiles',
            type: 'raster',
            source: 'carto',
            minzoom: 0,
            maxzoom: 20
          }
        ]
      },
      center: center,
      zoom: 15,
      attributionControl: false
    })

    map.current.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right')

    return () => {
      map.current?.remove()
      map.current = null
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length > 0])

  // Update center when it changes
  useEffect(() => {
    if (map.current && center) {
      map.current.flyTo({ center: center, zoom: 15 })
    }
  }, [center])

  // Add markers for items
  useEffect(() => {
    if (!map.current) return

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove())
    markersRef.current = []

    items.forEach((item) => {
      const color = item.available ? '#4ade80' : '#fb923c'
      const statusText = item.available ? 'Available' : 'Reserved'

      // Create custom marker element
      const el = document.createElement('div')
      el.className = 'custom-marker'
      el.innerHTML = `
        <div style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
          <div style="width: 14px; height: 14px; border-radius: 50%; background-color: ${color}; border: 2px solid white; box-shadow: 0 0 0 1px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.06), 0 2px 4px rgba(0,0,0,0.04);"></div>
          <div style="background: white; padding: 6px 10px; border-radius: 100px; font-size: 13px; font-weight: 500; box-shadow: 0 0 0 1px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.06), 0 2px 4px rgba(0,0,0,0.04); white-space: nowrap; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
            ${statusText}
          </div>
        </div>
      `

      el.addEventListener('click', () => {
        setSelectedItem(item)
      })

      const marker = new maplibregl.Marker({ element: el, anchor: 'left' })
        .setLngLat([item.owner.lng, item.owner.lat])
        .addTo(map.current!)

      markersRef.current.push(marker)
    })
  }, [items])

  const handleCloseSheet = useCallback(() => {
    setSelectedItem(null)
  }, [])

  const handleMessage = useCallback(() => {
    if (!user) {
      setPendingAction('message')
      setShowSignup(true)
    } else if (selectedItem) {
      navigate(`/chat/${selectedItem.id}/${selectedItem.user_id}`)
    }
  }, [user, selectedItem, navigate])

  const handleSignupComplete = () => {
    setShowSignup(false)
    if (pendingAction === 'message' && selectedItem) {
      navigate(`/chat/${selectedItem.id}/${selectedItem.user_id}`)
    }
    setPendingAction(null)
  }

  const handleShare = async () => {
    const shareData = {
      title: 'Stash',
      text: `I'm looking for a ${query} on Stash. Do you have one to lend?`,
      url: window.location.origin
    }

    if (navigator.share) {
      try {
        await navigator.share(shareData)
      } catch {
        console.log('Share cancelled')
      }
    } else {
      navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`)
      alert('Link copied to clipboard!')
    }
  }

  if (loading) {
    return (
      <div className="screen">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    )
  }

  // No results screen
  if (searchComplete && items.length === 0) {
    return (
      <div className="screen" style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        textAlign: 'center'
      }}>
        <button
          onClick={() => navigate('/')}
          style={{
            position: 'absolute',
            top: '16px',
            left: '16px',
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: 'white',
            border: 'none',
            boxShadow: '0 0 0 1px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.06), 0 2px 4px rgba(0,0,0,0.04)',
            fontSize: '20px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          ←
        </button>

        <div style={{ fontSize: '48px', marginBottom: '24px' }}>🔍</div>

        <h2 className="serif" style={{ fontSize: '32px', fontWeight: '400', marginBottom: '12px' }}>
          No {query}s nearby yet
        </h2>

        <p style={{ color: '#888', marginBottom: '32px', maxWidth: '280px', fontSize: '18px', fontWeight: '400' }}>
          more neighbors = more stuff
        </p>

        <button
          onClick={handleShare}
          style={{
            background: '#1a1a1a',
            color: 'white',
            padding: '16px 32px',
            borderRadius: '100px',
            fontSize: '16px',
            fontWeight: '400',
            border: 'none',
            cursor: 'pointer'
          }}
        >
          Share Stash
        </button>

        {showSignup && (
          <SignupModal
            onClose={() => setShowSignup(false)}
            onComplete={handleSignupComplete}
          />
        )}
      </div>
    )
  }

  return (
    <div className="screen map-screen">
      <button
        onClick={() => navigate('/')}
        style={{
          position: 'absolute',
          top: '16px',
          left: '16px',
          zIndex: 1000,
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          background: 'white',
          border: 'none',
          boxShadow: '0 0 0 1px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.06), 0 2px 4px rgba(0,0,0,0.04)',
          fontSize: '20px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        ←
      </button>

      <div ref={mapContainer} style={{ height: '100%', width: '100%' }} />

      <ItemSheet
        item={selectedItem}
        onClose={handleCloseSheet}
        onMessage={handleMessage}
      />

      {showSignup && (
        <SignupModal
          onClose={() => setShowSignup(false)}
          onComplete={handleSignupComplete}
        />
      )}
    </div>
  )
}
