import { useEffect, useState, useRef } from 'react'
import './SpotifyPlayer.css'

function SpotifyPlayer({ accessToken }) {
  const [player, setPlayer] = useState(null)
  const [deviceId, setDeviceId] = useState(null)
  const [currentTrack, setCurrentTrack] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [duration, setDuration] = useState(0)
  const playerRef = useRef(null)

  useEffect(() => {
    if (!accessToken) return

    // Cargar el SDK de Spotify
    const script = document.createElement('script')
    script.src = 'https://sdk.scdn.co/spotify-player.js'
    script.async = true
    document.body.appendChild(script)

    window.onSpotifyWebPlaybackSDKReady = () => {
      const spotifyPlayer = new window.Spotify.Player({
        name: 'Diogify Web Player',
        getOAuthToken: cb => { cb(accessToken) },
        volume: 0.5
      })

      // Listeners de eventos
      spotifyPlayer.addListener('ready', ({ device_id }) => {
        console.log('Player ready with Device ID', device_id)
        setDeviceId(device_id)
      })

      spotifyPlayer.addListener('not_ready', ({ device_id }) => {
        console.log('Device ID has gone offline', device_id)
      })

      spotifyPlayer.addListener('player_state_changed', state => {
        if (!state) return

        setCurrentTrack(state.track_window.current_track)
        setIsPlaying(!state.paused)
        setPosition(state.position)
        setDuration(state.duration)
      })

      spotifyPlayer.connect()
      setPlayer(spotifyPlayer)
      playerRef.current = spotifyPlayer
    }

    return () => {
      if (playerRef.current) {
        playerRef.current.disconnect()
      }
    }
  }, [accessToken])

  // Actualizar posición cada segundo
  useEffect(() => {
    if (!isPlaying) return

    const interval = setInterval(() => {
      if (playerRef.current) {
        playerRef.current.getCurrentState().then(state => {
          if (state) {
            setPosition(state.position)
          }
        })
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [isPlaying])

  const togglePlay = () => {
    if (player) {
      player.togglePlay()
    }
  }

  const skipNext = () => {
    if (player) {
      player.nextTrack()
    }
  }

  const skipPrevious = () => {
    if (player) {
      player.previousTrack()
    }
  }

  const seek = (e) => {
    const percent = e.target.value / 100
    const newPosition = duration * percent
    if (player) {
      player.seek(newPosition)
    }
  }

  const formatTime = (ms) => {
    const seconds = Math.floor(ms / 1000)
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // Exponer deviceId globalmente para que TrackItem pueda usarlo
  useEffect(() => {
    if (deviceId) {
      window.spotifyDeviceId = deviceId
    }
  }, [deviceId])

  if (!currentTrack) {
    return null
  }

  return (
    <div className="spotify-player">
      <div className="player-track-info">
        {currentTrack.album.images[0]?.url && (
          <img
            src={currentTrack.album.images[0].url}
            alt={currentTrack.name}
            className="player-album-art"
          />
        )}
        <div className="player-track-details">
          <div className="player-track-name">{currentTrack.name}</div>
          <div className="player-track-artist">
            {currentTrack.artists.map(artist => artist.name).join(', ')}
          </div>
        </div>
      </div>

      <div className="player-controls">
        <button onClick={skipPrevious} className="player-control-btn" title="Anterior">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
          </svg>
        </button>

        <button onClick={togglePlay} className="player-control-btn player-play-main" title={isPlaying ? 'Pausar' : 'Reproducir'}>
          {isPlaying ? (
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z"/>
            </svg>
          )}
        </button>

        <button onClick={skipNext} className="player-control-btn" title="Siguiente">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
          </svg>
        </button>
      </div>

      <div className="player-progress">
        <span className="player-time">{formatTime(position)}</span>
        <input
          type="range"
          min="0"
          max="100"
          value={duration ? (position / duration) * 100 : 0}
          onChange={seek}
          className="player-progress-bar"
        />
        <span className="player-time">{formatTime(duration)}</span>
      </div>
    </div>
  )
}

export default SpotifyPlayer
