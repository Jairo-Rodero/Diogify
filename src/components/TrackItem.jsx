import { useDraggable } from '@dnd-kit/core'
import './TrackItem.css'

function TrackItem({ track, playlistId, onDelete, accessToken }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `${track.id}-${playlistId}`,
    data: { track, playlistId }
  })

  const handleDelete = (e) => {
    e.stopPropagation()
    if (onDelete) onDelete(track)
  }

  const handleAlbumClick = async (e) => {
    e.stopPropagation()
    e.preventDefault()

    if (!accessToken) return

    let deviceId = window.spotifyDeviceId
    if (!deviceId) {
      for (let i = 0; i < 6; i++) {
        await new Promise(resolve => setTimeout(resolve, 500))
        deviceId = window.spotifyDeviceId
        if (deviceId) break
      }
    }

    if (!deviceId) {
      alert('El reproductor web aún se está cargando. Por favor, espera un momento e intenta de nuevo.')
      return
    }

    try {
      const response = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ uris: [track.uri], position_ms: 0 })
      })

      if (!response.ok && response.status !== 204) {
        const errorData = await response.json()
        console.error('Error al reproducir:', errorData)
      }
    } catch (error) {
      console.error('Error al reproducir la canción:', error)
    }
  }

  return (
    <div
      ref={setNodeRef}
      className={`track-item ${isDragging ? 'dragging' : ''}`}
    >
      <div className="track-item-main-row">
        {track.album?.images?.[2]?.url && (
          <div
            className="track-item-image-container"
            onClick={handleAlbumClick}
            title="Reproducir en Spotify"
          >
            <img
              src={track.album.images[2].url}
              alt={track.name}
              className="track-item-image"
            />
            <div className="track-item-play-overlay">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z"/>
              </svg>
            </div>
          </div>
        )}
        <div {...listeners} {...attributes} className="track-item-draggable">
          <div className="track-item-info">
            <div className="track-item-name">{track.name}</div>
            <div className="track-item-artist">
              {track.artists?.map(artist => artist.name).join(', ')}
            </div>
          </div>
          <div className="track-item-drag-handle">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 5h2v2H9V5zm0 4h2v2H9V9zm0 4h2v2H9v-2zm0 4h2v2H9v-2zm4-12h2v2h-2V5zm0 4h2v2h-2V9zm0 4h2v2h-2v-2zm0 4h2v2h-2v-2z"/>
            </svg>
          </div>
        </div>
        <button
          className="track-item-delete-btn"
          onClick={handleDelete}
          title="Eliminar canción"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z"/>
            <line x1="10" y1="11" x2="10" y2="17"/>
            <line x1="14" y1="11" x2="14" y2="17"/>
          </svg>
        </button>
      </div>
    </div>
  )
}

export default TrackItem
