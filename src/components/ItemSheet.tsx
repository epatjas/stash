import type { ItemWithOwner } from '../lib/database.types'

interface ItemSheetProps {
  item: ItemWithOwner | null
  onClose: () => void
  onMessage: () => void
}

export default function ItemSheet({ item, onClose, onMessage }: ItemSheetProps) {
  if (!item) return null

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  return (
    <>
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1000
        }}
        onClick={handleBackdropClick}
      />
      <div className={`item-sheet ${item ? 'open' : ''}`}>
        <div className="item-sheet-header">
          <div className="item-owner">
            <div className="owner-avatar">
              {item.owner.name.charAt(0).toUpperCase()}
            </div>
            <span className="owner-name italic">{item.owner.name}</span>
          </div>
          <div className={`availability-badge ${item.available ? 'available' : 'reserved'}`}>
            <span className="dot"></span>
            <span>{item.available ? 'Available' : 'Reserved'}</span>
          </div>
        </div>

        <h2 className="item-name">{item.name}</h2>
        <p className="item-address">{item.owner.address}</p>

        <button className="message-button" onClick={onMessage}>
          Message
        </button>
      </div>
    </>
  )
}
