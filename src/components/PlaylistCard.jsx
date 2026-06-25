import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import TrackItem from './TrackItem'
import './PlaylistCard.css'
import { getRecommendations } from '../services/groqService'

async function playTrackOnSpotify(track, accessToken) {
  if (!accessToken) return

  let deviceId = window.spotifyDeviceId
  if (!deviceId) {
    for (let i = 0; i < 6; i++) {
      await new Promise(resolve => setTimeout(resolve, 500))
      deviceId = window.spotifyDeviceId
      if (deviceId) break
    }
  }
  if (!deviceId) return

  try {
    await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ uris: [track.uri], position_ms: 0 })
    })
  } catch (error) {
    console.error('Error al reproducir la canción:', error)
  }
}

function PlaylistCard({ playlist, tracks, loading, accessToken, onUpdateName, onAddTrack, onDeleteTrack }) {
  const [editingName, setEditingName] = useState(false)
  const [newName, setNewName] = useState(playlist.name)
  const [savingName, setSavingName] = useState(false)
  const [filterQuery, setFilterQuery] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [showSuccessToast, setShowSuccessToast] = useState(false)
  const [recommendations, setRecommendations] = useState([])
  const [loadingRecommendations, setLoadingRecommendations] = useState(false)
  const [showRecommendations, setShowRecommendations] = useState(false)
  const [showAudioParams, setShowAudioParams] = useState(false)
  const [audioParams, setAudioParams] = useState({
    energy: 'cualquiera',
    mood: 'cualquiera',
    danceability: 'cualquiera',
    acousticness: 'cualquiera',
    tempo: 'cualquiera',
    customPreferences: ''
  })

  const { setNodeRef, isOver } = useDroppable({
    id: playlist.id,
    data: { playlistId: playlist.id }
  })

  const filteredTracks = tracks.filter(item =>
    item.track.name.toLowerCase().includes(filterQuery.toLowerCase()) ||
    item.track.artists?.some(artist =>
      artist.name.toLowerCase().includes(filterQuery.toLowerCase())
    )
  )

  const handleSearch = async (query) => {
    setSearchQuery(query)

    if (!query.trim()) {
      setSearchResults([])
      setShowSearchResults(false)
      return
    }

    setSearching(true)
    setShowSearchResults(true)

    try {
      const response = await fetch(
        `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=8`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      )
      const data = await response.json()
      setSearchResults(data.tracks?.items || [])
    } catch (error) {
      console.error('Error searching:', error)
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }

  const handleAddTrack = async (track) => {
    try {
      const response = await fetch(`https://api.spotify.com/v1/playlists/${playlist.id}/tracks`, {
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

      // Notificar al componente padre para actualizar la lista
      if (onAddTrack) {
        onAddTrack(playlist.id, track)
      }

      // Mostrar notificación de éxito
      setShowSuccessToast(true)
      setTimeout(() => setShowSuccessToast(false), 2000)

      // Limpiar búsqueda
      setSearchQuery('')
      setSearchResults([])
      setShowSearchResults(false)
    } catch (error) {
      console.error('Error adding track:', error)
      alert('Error al añadir la canción. Por favor, intenta de nuevo.')
    }
  }

  const handleSaveName = async () => {
    if (!newName.trim() || savingName) return

    setSavingName(true)
    try {
      const response = await fetch(`https://api.spotify.com/v1/playlists/${playlist.id}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: newName
        })
      })

      if (response.ok) {
        onUpdateName(playlist.id, newName)
        setEditingName(false)
      }
    } catch (error) {
      console.error('Error updating playlist name:', error)
    } finally {
      setSavingName(false)
    }
  }

  const handleDeleteTrack = async (track) => {
    try {
      const response = await fetch(`https://api.spotify.com/v1/playlists/${playlist.id}/tracks`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          tracks: [{ uri: track.uri }]
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        console.error('Spotify API error:', errorData)
        alert(`Error al eliminar la canción: ${errorData.error?.message || 'Error desconocido'}`)
        return
      }

      // Notificar al componente padre para actualizar la lista
      if (onDeleteTrack) {
        onDeleteTrack(playlist.id, track)
      }
    } catch (error) {
      console.error('Error deleting track:', error)
      alert('Error al eliminar la canción. Por favor, intenta de nuevo.')
    }
  }

  const fetchRecommendations = async () => {
    if (tracks.length === 0 || loadingRecommendations) return

    setLoadingRecommendations(true)
    setShowRecommendations(true)

    try {
      // Obtener recomendaciones desde Groq con parámetros de audio
      const groqRecommendations = await getRecommendations(tracks, audioParams)

      if (groqRecommendations.length === 0) {
        setRecommendations([])
        setLoadingRecommendations(false)
        return
      }

      // Buscar cada recomendación en Spotify
      const spotifyTracks = []

      for (const rec of groqRecommendations) {
        try {
          const searchQuery = `${rec.name} ${rec.artist}`
          const response = await fetch(
            `https://api.spotify.com/v1/search?q=${encodeURIComponent(searchQuery)}&type=track&limit=1`,
            {
              headers: {
                Authorization: `Bearer ${accessToken}`
              }
            }
          )

          if (response.ok) {
            const data = await response.json()
            if (data.tracks?.items?.[0]) {
              spotifyTracks.push(data.tracks.items[0])
            }
          }
        } catch (error) {
          console.error('Error searching track:', rec, error)
        }
      }

      setRecommendations(spotifyTracks)
    } catch (error) {
      console.error('Error fetching recommendations:', error)
      setRecommendations([])
    } finally {
      setLoadingRecommendations(false)
    }
  }

  const updateAudioParam = (param, value) => {
    setAudioParams(prev => ({
      ...prev,
      [param]: value
    }))
  }

  const resetAudioParams = () => {
    setAudioParams({
      energy: 'cualquiera',
      mood: 'cualquiera',
      danceability: 'cualquiera',
      acousticness: 'cualquiera',
      tempo: 'cualquiera',
      customPreferences: ''
    })
  }

  return (
    <div
      ref={setNodeRef}
      className={`playlist-card-container ${isOver ? 'drag-over' : ''}`}
    >
      <div className="playlist-card-header">
        {playlist.images?.[0]?.url ? (
          <img
            src={playlist.images[0].url}
            alt={playlist.name}
            className="playlist-card-image"
          />
        ) : (
          <div className="playlist-card-image-placeholder">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3v9.28c-.47-.17-.97-.28-1.5-.28C8.01 12 6 14.01 6 16.5S8.01 21 10.5 21c2.31 0 4.2-1.75 4.45-4H15V6h4V3h-7z"/>
            </svg>
          </div>
        )}

        <div className="playlist-card-info">
          {editingName ? (
            <div className="edit-name-inline">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="edit-name-input-inline"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveName()
                  if (e.key === 'Escape') setEditingName(false)
                }}
              />
              <div className="edit-name-actions-inline">
                <button
                  className="save-btn-inline"
                  onClick={handleSaveName}
                  disabled={savingName}
                >
                  ✓
                </button>
                <button
                  className="cancel-btn-inline"
                  onClick={() => setEditingName(false)}
                  disabled={savingName}
                >
                  ✕
                </button>
              </div>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <h3 className="playlist-card-title">{playlist.name}</h3>
                <button
                  className="rename-btn-small"
                  onClick={() => setEditingName(true)}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
              </div>
            </>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.15rem' }}>
            <p className="playlist-card-count">{tracks.length} canciones</p>
            {tracks.length > 0 && (
              <>
                <button
                  className="recommendations-toggle-btn"
                  onClick={fetchRecommendations}
                  disabled={loadingRecommendations}
                  title="Ver recomendaciones"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2v6m0 4v10M5.6 5.6l4.2 4.2m4.4 4.4l4.2 4.2M2 12h6m4 0h10M5.6 18.4l4.2-4.2m4.4-4.4l4.2-4.2"/>
                  </svg>
                  Sugeridas
                </button>
                <button
                  className="params-toggle-btn"
                  onClick={() => setShowAudioParams(!showAudioParams)}
                  title="Ajustar parámetros de audio"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="3"/>
                    <path d="M12 1v6m0 6v10M3.93 3.93l4.24 4.24m5.66 5.66l4.24 4.24M1 12h6m6 0h10M3.93 20.07l4.24-4.24m5.66-5.66l4.24-4.24"/>
                  </svg>
                  Filtros
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Sección de parámetros de audio */}
      {showAudioParams && (
        <div className="audio-params-section">
          <div className="audio-params-header">
            <h4>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18M7 12h10M5 18h14"/>
              </svg>
              Parámetros de Audio
            </h4>
            <div className="audio-params-actions">
              <button className="reset-params-btn" onClick={resetAudioParams} title="Resetear parámetros">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                  <path d="M3 3v5h5"/>
                </svg>
                Reset
              </button>
              <button className="close-params-btn" onClick={() => setShowAudioParams(false)} title="Cerrar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
          </div>

          <div className="audio-params-grid">
            {/* Energía */}
            <div className="audio-param-item">
              <div className="audio-param-label">Energía</div>
              <select
                value={audioParams.energy}
                onChange={(e) => updateAudioParam('energy', e.target.value)}
                className="audio-param-select"
              >
                <option value="cualquiera">Cualquiera</option>
                <option value="relajada">Relajada</option>
                <option value="moderada">Moderada</option>
                <option value="enérgica">Enérgica</option>
                <option value="muy enérgica">Muy enérgica</option>
              </select>
            </div>

            {/* Ambiente/Mood */}
            <div className="audio-param-item">
              <div className="audio-param-label">Ambiente</div>
              <select
                value={audioParams.mood}
                onChange={(e) => updateAudioParam('mood', e.target.value)}
                className="audio-param-select"
              >
                <option value="cualquiera">Cualquiera</option>
                <option value="triste">Triste</option>
                <option value="melancólico">Melancólico</option>
                <option value="neutral">Neutral</option>
                <option value="alegre">Alegre</option>
                <option value="muy alegre">Muy alegre</option>
                <option value="eufórico">Eufórico</option>
              </select>
            </div>

            {/* Bailabilidad */}
            <div className="audio-param-item">
              <div className="audio-param-label">Bailabilidad</div>
              <select
                value={audioParams.danceability}
                onChange={(e) => updateAudioParam('danceability', e.target.value)}
                className="audio-param-select"
              >
                <option value="cualquiera">Cualquiera</option>
                <option value="poco bailable">Poco bailable</option>
                <option value="moderada">Moderada</option>
                <option value="muy bailable">Muy bailable</option>
              </select>
            </div>

            {/* Acústica */}
            <div className="audio-param-item">
              <div className="audio-param-label">Sonido</div>
              <select
                value={audioParams.acousticness}
                onChange={(e) => updateAudioParam('acousticness', e.target.value)}
                className="audio-param-select"
              >
                <option value="cualquiera">Cualquiera</option>
                <option value="acústico">Acústico</option>
                <option value="mixto">Mixto</option>
                <option value="electrónico">Electrónico</option>
                <option value="muy producido">Muy producido</option>
              </select>
            </div>

            {/* Tempo */}
            <div className="audio-param-item">
              <div className="audio-param-label">Tempo</div>
              <select
                value={audioParams.tempo}
                onChange={(e) => updateAudioParam('tempo', e.target.value)}
                className="audio-param-select"
              >
                <option value="cualquiera">Cualquiera</option>
                <option value="muy lento">Muy lento</option>
                <option value="lento">Lento</option>
                <option value="moderado">Moderado</option>
                <option value="rápido">Rápido</option>
                <option value="muy rápido">Muy rápido</option>
              </select>
            </div>

            {/* Campo de texto libre */}
            <div className="audio-param-item">
              <div className="audio-param-label">Preferencias adicionales</div>
              <textarea
                value={audioParams.customPreferences}
                onChange={(e) => updateAudioParam('customPreferences', e.target.value)}
                className="audio-param-textarea"
                placeholder="Ej: canciones en español, estilo rock alternativo, voces femeninas..."
                rows="3"
              />
            </div>
          </div>
        </div>
      )}

      {/* Sección de recomendaciones */}
      {showRecommendations && (
        <div className="recommendations-section">
          <div className="recommendations-header">
            <span>Canciones sugeridas</span>
            <button
              className="close-recommendations-btn"
              onClick={() => setShowRecommendations(false)}
              title="Cerrar"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
          <div className="recommendations-list">
            {loadingRecommendations ? (
              <div className="loading-recommendations">
                <div className="spinner-small"></div>
                <span>Buscando sugerencias...</span>
              </div>
            ) : recommendations.length > 0 ? (
              recommendations.map((track) => (
                <div
                  key={track.id}
                  className="recommendation-item"
                  onClick={() => handleAddTrack(track)}
                >
                  {track.album?.images?.[2]?.url && (
                    <div
                      className="recommendation-image-container"
                      onClick={(e) => {
                        e.stopPropagation()
                        playTrackOnSpotify(track, accessToken)
                      }}
                      title="Reproducir en Spotify"
                    >
                      <img src={track.album.images[2].url} alt={track.name} className="recommendation-image" />
                      <div className="recommendation-play-overlay">
                        <svg viewBox="0 0 24 24" fill="currentColor">
                          <path d="M8 5v14l11-7z"/>
                        </svg>
                      </div>
                    </div>
                  )}
                  <div className="recommendation-info">
                    <div className="recommendation-name">{track.name}</div>
                    <div className="recommendation-artist">
                      {track.artists?.map(a => a.name).join(', ')}
                    </div>
                  </div>
                  <svg className="add-icon-small" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="5" x2="12" y2="19"/>
                    <line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                </div>
              ))
            ) : (
              <div className="no-recommendations">
                <p>No se encontraron sugerencias</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Buscador para agregar nuevas canciones */}
      <div className="playlist-card-search">
        <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8"/>
          <path d="m21 21-4.35-4.35"/>
        </svg>
        <input
          type="text"
          placeholder="Agregar canciones desde Spotify..."
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => searchQuery && setShowSearchResults(true)}
          className="playlist-card-search-input"
        />
        {searchQuery && (
          <button
            className="clear-search-btn-card"
            onClick={() => {
              setSearchQuery('')
              setSearchResults([])
              setShowSearchResults(false)
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        )}

        {showSearchResults && (
          <div className="card-search-results-dropdown">
            {searching ? (
              <div className="search-loading">
                <div className="spinner-small"></div>
                <span>Buscando...</span>
              </div>
            ) : searchResults.length > 0 ? (
              searchResults.map((track) => (
                <div
                  key={track.id}
                  className="search-result-item"
                  onClick={() => handleAddTrack(track)}
                >
                  {track.album?.images?.[2]?.url && (
                    <img src={track.album.images[2].url} alt={track.name} className="search-result-image" />
                  )}
                  <div className="search-result-info">
                    <div className="search-result-name">{track.name}</div>
                    <div className="search-result-artist">
                      {track.artists?.map(a => a.name).join(', ')}
                    </div>
                  </div>
                  <svg className="add-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="5" x2="12" y2="19"/>
                    <line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                </div>
              ))
            ) : (
              <div className="no-search-results">
                <p>No se encontraron resultados</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Buscador para filtrar canciones existentes */}
      <div className="playlist-card-filter">
        <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8"/>
          <path d="m21 21-4.35-4.35"/>
        </svg>
        <input
          type="text"
          placeholder="Filtrar en esta playlist..."
          value={filterQuery}
          onChange={(e) => setFilterQuery(e.target.value)}
          className="playlist-card-search-input"
        />
        {filterQuery && (
          <button
            className="clear-search-btn-card"
            onClick={() => setFilterQuery('')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        )}
      </div>

      <div className="playlist-card-tracks">
        {loading ? (
          <div className="loading-tracks-card">
            <div className="spinner-small"></div>
            <p>Cargando...</p>
          </div>
        ) : filteredTracks.length > 0 ? (
          filteredTracks.map((item, index) => (
            <TrackItem
              key={`${item.track.id}-${index}`}
              track={item.track}
              playlistId={playlist.id}
              onDelete={handleDeleteTrack}
              accessToken={accessToken}
            />
          ))
        ) : searchQuery ? (
          <div className="no-results">
            <p>No se encontraron canciones</p>
          </div>
        ) : (
          <div className="no-results">
            <p>No hay canciones en esta playlist</p>
          </div>
        )}
      </div>

      {/* Toast de éxito */}
      {showSuccessToast && (
        <div className="success-toast">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 12l5 5L20 7"/>
          </svg>
          <span>Canción añadida</span>
        </div>
      )}
    </div>
  )
}

export default PlaylistCard
