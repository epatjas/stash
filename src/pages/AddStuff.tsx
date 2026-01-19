import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check } from 'lucide-react'
import { useAuthContext } from '../context/AuthContext'
import { useItems } from '../hooks/useItems'
import { commonItems } from '../lib/commonItems'
import SignupModal from '../components/SignupModal'

interface SelectedItem {
  name: string
  details: string
}

export default function AddStuff() {
  const navigate = useNavigate()
  const { user } = useAuthContext()
  const { addItem } = useItems()
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([])
  const [showSignup, setShowSignup] = useState(false)
  const [loading, setLoading] = useState(false)
  const [customItem, setCustomItem] = useState('')
  const [showCustomInput, setShowCustomInput] = useState(false)

  const isSelected = (item: string) => selectedItems.some(i => i.name === item)

  const toggleItem = (item: string) => {
    if (item === 'Other') {
      setShowCustomInput(true)
      return
    }
    setSelectedItems(prev =>
      isSelected(item)
        ? prev.filter(i => i.name !== item)
        : [...prev, { name: item, details: '' }]
    )
  }

  const updateDetails = (itemName: string, details: string) => {
    setSelectedItems(prev =>
      prev.map(i => i.name === itemName ? { ...i, details } : i)
    )
  }

  const handleAddCustom = () => {
    if (customItem.trim()) {
      setSelectedItems(prev => [...prev, { name: customItem.trim(), details: '' }])
      setCustomItem('')
      setShowCustomInput(false)
    }
  }

  const handleRegister = async () => {
    if (!user) {
      setShowSignup(true)
      return
    }

    await saveItems()
  }

  const saveItems = async () => {
    if (selectedItems.length === 0 || !user) return

    setLoading(true)
    try {
      for (const item of selectedItems) {
        await addItem(user.id, item.name, item.details || undefined)
      }
      navigate('/my-stuff?tab=stuff')
    } catch (error) {
      console.error('Failed to add items:', error)
      alert('Failed to add items. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSignupComplete = () => {
    setShowSignup(false)
    // User is now logged in, save items
    saveItems()
  }

  // Show all common items except "Other" (handled separately)
  const displayItems = commonItems.filter(item => item !== 'Other')

  return (
    <div className="screen add-stuff-screen">
      <h1 className="title serif" style={{ fontWeight: '400', paddingTop: '40px' }}>What's in your stash?</h1>

      <div className="items-grid">
        {displayItems.map((item) => {
          const selected = isSelected(item)
          const selectedItem = selectedItems.find(i => i.name === item)
          return (
            <div
              key={item}
              className={`grid-item ${selected ? 'selected' : ''}`}
              onClick={() => !selected && toggleItem(item)}
              style={{ cursor: selected ? 'default' : 'pointer' }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: selected ? '500' : '400' }}>{item}</div>
                {selected && (
                  <input
                    type="text"
                    placeholder="Add details (optional)"
                    value={selectedItem?.details || ''}
                    onChange={(e) => updateDetails(item, e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      width: '100%',
                      marginTop: '8px',
                      padding: '0',
                      border: 'none',
                      background: 'transparent',
                      fontSize: '14px',
                      color: '#888',
                      outline: 'none'
                    }}
                  />
                )}
              </div>
              {selected && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleItem(item)
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '4px'
                  }}
                >
                  <Check size={20} strokeWidth={2} />
                </button>
              )}
            </div>
          )
        })}

        {showCustomInput ? (
          <div className="grid-item" style={{ flexDirection: 'column', gap: '8px' }}>
            <input
              type="text"
              placeholder="What is it?"
              value={customItem}
              onChange={(e) => setCustomItem(e.target.value)}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #ddd',
                borderRadius: '8px'
              }}
              autoFocus
            />
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={handleAddCustom}
                style={{
                  flex: 1,
                  padding: '8px',
                  background: '#1a1a1a',
                  color: 'white',
                  borderRadius: '8px'
                }}
              >
                Add
              </button>
              <button
                onClick={() => setShowCustomInput(false)}
                style={{
                  padding: '8px 16px',
                  background: '#eee',
                  borderRadius: '8px'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            className="grid-item"
            onClick={() => toggleItem('Other')}
          >
            <span>Other, what?</span>
          </button>
        )}

        {/* Show selected custom items */}
        {selectedItems
          .filter(item => !commonItems.includes(item.name))
          .map((item) => (
            <div
              key={item.name}
              className="grid-item selected"
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '500' }}>{item.name}</div>
                <input
                  type="text"
                  placeholder="Add details (optional)"
                  value={item.details}
                  onChange={(e) => updateDetails(item.name, e.target.value)}
                  style={{
                    width: '100%',
                    marginTop: '8px',
                    padding: '0',
                    border: 'none',
                    background: 'transparent',
                    fontSize: '14px',
                    color: '#888',
                    outline: 'none'
                  }}
                />
              </div>
              <button
                onClick={() => toggleItem(item.name)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                <Check size={20} strokeWidth={2} />
              </button>
            </div>
          ))}
      </div>

      <div className="bottom-button-container">
        <button
          className="register-button"
          onClick={handleRegister}
          disabled={selectedItems.length === 0 || loading}
          style={{ width: 'auto', padding: '16px 48px' }}
        >
          {loading ? 'Adding...' : user ? 'Add to my stash' : 'Register & add'}
        </button>
      </div>

      {showSignup && (
        <SignupModal
          onClose={() => setShowSignup(false)}
          onComplete={handleSignupComplete}
        />
      )}
    </div>
  )
}
