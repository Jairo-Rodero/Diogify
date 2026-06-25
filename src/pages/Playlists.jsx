import { useEffect, useState } from 'react'
import { DndContext, DragOverlay, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import PlaylistCard from '../components/PlaylistCard'
import TrackItem from '../components/TrackItem'
import './Playlists.css'

function Playlists({ accessToken, sidebarOpen, onToggleSidebar }) {
  const [playlists, setPlaylists] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedPlaylists, setSelectedPlaylists] = useState([])
  const [playlistsTracks, setPlaylistsTracks] = useState({})
  const [loadingTracks, setLoadingTracks] = useState({})
  const [activeTrack, setActiveTrack] = useState(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newPlaylistName, setNewPlaylistName] = useState('')
  const [newPlaylistDescription, setNewPlaylistDescription] = useState('')
  const [creatingPlaylist, setCreatingPlaylist] = useState(false)

  useEffect(() => {
    if (accessToken) {
      fetchAllPlaylists()
    }
  }, [accessToken])

  const fetchAllPlaylists = async () => {
    try {
      let allPlaylists = []
      let url = 'https://api.spotify.com/v1/me/playlists?limit=50'

      while (url) {
        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        })
        const data = await response.json()
        allPlaylists = [...allPlaylists, ...(data.items || [])]
        url = data.next // URL para la siguiente página, null si no hay más
      }

      setPlaylists(allPlaylists)
      setLoading(false)
    } catch (error) {
      console.error('Error fetching playlists:', error)
      setLoading(false)
    }
  }

  const togglePlaylistSelection = (playlist) => {
    setSelectedPlaylists(prev => {
      const isSelected = prev.some(p => p.id === playlist.id)
      if (isSelected) {
        return prev.filter(p => p.id !== playlist.id)
      } else {
        // Cargar canciones cuando se selecciona
        if (!playlistsTracks[playlist.id]) {
          fetchPlaylistTracks(playlist.id)
        }
        // Cerrar sidebar en móvil cuando se selecciona una playlist
        if (onToggleSidebar) onToggleSidebar(false)
        return [...prev, playlist]
      }
    })
  }

  const isPlaylistSelected = (playlistId) => {
    return selectedPlaylists.some(p => p.id === playlistId)
  }

  const fetchPlaylistTracks = async (playlistId) => {
    setLoadingTracks(prev => ({ ...prev, [playlistId]: true }))
    try {
      const response = await fetch(
        `https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=100`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      )
      const data = await response.json()
      setPlaylistsTracks(prev => ({
        ...prev,
        [playlistId]: data.items?.filter(item => item.track) || []
      }))
    } catch (error) {
      console.error('Error fetching tracks:', error)
    } finally {
      setLoadingTracks(prev => ({ ...prev, [playlistId]: false }))
    }
  }

  const handleDragStart = (event) => {
    const { active } = event
    setActiveTrack(active.data.current.track)
  }

  const handleDragEnd = async (event) => {
    const { active, over } = event
    setActiveTrack(null)

    if (!over) return

    const sourcePlaylistId = active.data.current.playlistId
    const targetPlaylistId = over.data.current.playlistId
    const track = active.data.current.track

    // Si es la misma playlist, no hacer nada
    if (sourcePlaylistId === targetPlaylistId) return

    try {
      // Agregar la canción a la playlist de destino
      const response = await fetch(`https://api.spotify.com/v1/playlists/${targetPlaylistId}/tracks`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          uris: [track.uri]
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        console.error('Spotify API error:', errorData)
        alert(`Error al añadir la canción: ${errorData.error?.message || 'Error desconocido'}`)
        return
      }

      // Actualizar el estado local solo si la API tuvo éxito
      setPlaylistsTracks(prev => ({
        ...prev,
        [targetPlaylistId]: [
          { track, added_at: new Date().toISOString() },
          ...(prev[targetPlaylistId] || [])
        ]
      }))

      // Opcional: Remover de la playlist origen
      // Puedes descomentar esto si quieres mover en lugar de copiar
      /*
      const sourceTrackIndex = playlistsTracks[sourcePlaylistId].findIndex(
        item => item.track.uri === track.uri
      )
      if (sourceTrackIndex !== -1) {
        await fetch(`https://api.spotify.com/v1/playlists/${sourcePlaylistId}/tracks`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            tracks: [{ uri: track.uri }]
          })
        })

        setPlaylistsTracks(prev => ({
          ...prev,
          [sourcePlaylistId]: prev[sourcePlaylistId].filter(
            (_, idx) => idx !== sourceTrackIndex
          )
        }))
      }
      */

    } catch (error) {
      console.error('Error moving track:', error)
      alert('Error al mover la canción. Por favor, intenta de nuevo.')
    }
  }

  const updatePlaylistName = (playlistId, newName) => {
    setSelectedPlaylists(prev =>
      prev.map(p => p.id === playlistId ? { ...p, name: newName } : p)
    )
    setPlaylists(prev =>
      prev.map(p => p.id === playlistId ? { ...p, name: newName } : p)
    )
  }

  const clearSelection = () => {
    setSelectedPlaylists([])
  }

  const handleCreatePlaylist = async () => {
    if (!newPlaylistName.trim() || creatingPlaylist) return

    setCreatingPlaylist(true)
    try {
      // Obtener el ID del usuario
      const userResponse = await fetch('https://api.spotify.com/v1/me', {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      })
      const userData = await userResponse.json()

      // Crear la playlist
      const response = await fetch(
        `https://api.spotify.com/v1/users/${userData.id}/playlists`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: newPlaylistName,
            description: newPlaylistDescription || '',
            public: false
          })
        }
      )

      if (response.ok) {
        const newPlaylist = await response.json()
        setPlaylists(prev => [newPlaylist, ...prev])
        setShowCreateModal(false)
        setNewPlaylistName('')
        setNewPlaylistDescription('')
      }
    } catch (error) {
      console.error('Error creating playlist:', error)
    } finally {
      setCreatingPlaylist(false)
    }
  }

  const handleAddTrack = (playlistId, track) => {
    // Añadir al principio de la lista para que sea visible inmediatamente
    setPlaylistsTracks(prev => ({
      ...prev,
      [playlistId]: [
        { track, added_at: new Date().toISOString() },
        ...(prev[playlistId] || [])
      ]
    }))
  }

  const handleDeleteTrack = (playlistId, track) => {
    // Eliminar la canción de la lista local
    setPlaylistsTracks(prev => ({
      ...prev,
      [playlistId]: (prev[playlistId] || []).filter(
        item => item.track.uri !== track.uri
      )
    }))
  }

  return (
    <main className="main-content playlists-page">
      {/* Overlay para cerrar sidebar en móvil */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => onToggleSidebar && onToggleSidebar(false)}
        />
      )}

      <DndContext
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >

      <div className="playlists-container">
        <aside className={`playlists-sidebar ${sidebarOpen ? 'open' : ''}`}>
          <div className="sidebar-header">
            <div className="sidebar-title-section">
              <h2>Mis Playlists</h2>
              <span className="playlist-count">{playlists.length}</span>
            </div>
            <button
              className="create-playlist-btn"
              onClick={() => setShowCreateModal(true)}
              title="Crear nueva playlist"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </button>
          </div>

          {loading ? (
            <div className="loading-playlists">
              <div className="spinner"></div>
              <p>Cargando playlists...</p>
            </div>
          ) : (
            <div className="playlists-list">
              {playlists.map((playlist) => (
                <div
                  key={playlist.id}
                  className={`playlist-item ${isPlaylistSelected(playlist.id) ? 'selected' : ''}`}
                  onClick={() => togglePlaylistSelection(playlist)}
                >
                  <div className="playlist-checkbox">
                    <div className={`checkbox ${isPlaylistSelected(playlist.id) ? 'checked' : ''}`}>
                      {isPlaylistSelected(playlist.id) && (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <path d="M5 12l5 5L20 7"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  {playlist.images?.[0]?.url ? (
                    <img
                      src={playlist.images[0].url}
                      alt={playlist.name}
                      className="playlist-image"
                    />
                  ) : (
                    <div className="playlist-image-placeholder">
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 3v9.28c-.47-.17-.97-.28-1.5-.28C8.01 12 6 14.01 6 16.5S8.01 21 10.5 21c2.31 0 4.2-1.75 4.45-4H15V6h4V3h-7z"/>
                      </svg>
                    </div>
                  )}
                  <div className="playlist-info">
                    <h3 className="playlist-name">{playlist.name}</h3>
                    <p className="playlist-tracks">{playlist.tracks.total} canciones</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        <div className="playlists-main">
          {selectedPlaylists.length > 0 ? (
            <div className="selected-playlists-panel">
              <div className="panel-header">
                <h2>Playlists Seleccionadas ({selectedPlaylists.length})</h2>
                <button className="clear-selection-btn" onClick={clearSelection}>
                  Limpiar selección
                </button>
              </div>

              <div className="playlists-cards-grid">
                {selectedPlaylists.map((playlist) => (
                  <PlaylistCard
                    key={playlist.id}
                    playlist={playlist}
                    tracks={playlistsTracks[playlist.id] || []}
                    loading={loadingTracks[playlist.id]}
                    accessToken={accessToken}
                    onUpdateName={updatePlaylistName}
                    onAddTrack={handleAddTrack}
                    onDeleteTrack={handleDeleteTrack}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="no-playlist-selected">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
              </svg>
              <p>Selecciona una o más playlists para gestionar</p>
            </div>
          )}
        </div>
      </div>

        <DragOverlay>
          {activeTrack ? (
            <div className="dragging-track">
              {activeTrack.album?.images?.[2]?.url && (
                <img src={activeTrack.album.images[2].url} alt={activeTrack.name} />
              )}
              <div className="dragging-track-info">
                <div className="dragging-track-name">{activeTrack.name}</div>
                <div className="dragging-track-artist">
                  {activeTrack.artists?.map(a => a.name).join(', ')}
                </div>
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Modal de crear playlist */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Crear Nueva Playlist</h2>
              <button
                className="modal-close-btn"
                onClick={() => setShowCreateModal(false)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label htmlFor="playlist-name">Nombre de la playlist</label>
                <input
                  id="playlist-name"
                  type="text"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder="Mi nueva playlist"
                  className="modal-input"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreatePlaylist()
                    if (e.key === 'Escape') setShowCreateModal(false)
                  }}
                />
              </div>

              <div className="form-group">
                <label htmlFor="playlist-description">Descripción (opcional)</label>
                <textarea
                  id="playlist-description"
                  value={newPlaylistDescription}
                  onChange={(e) => setNewPlaylistDescription(e.target.value)}
                  placeholder="Describe tu playlist..."
                  className="modal-textarea"
                  rows="3"
                />
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="modal-btn modal-btn-secondary"
                onClick={() => setShowCreateModal(false)}
                disabled={creatingPlaylist}
              >
                Cancelar
              </button>
              <button
                className="modal-btn modal-btn-primary"
                onClick={handleCreatePlaylist}
                disabled={!newPlaylistName.trim() || creatingPlaylist}
              >
                {creatingPlaylist ? 'Creando...' : 'Crear Playlist'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default Playlists
