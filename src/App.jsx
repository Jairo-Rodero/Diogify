import { useEffect, useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import './App.css'
import Header from './components/Header'
import Playlists from './pages/Playlists'
import SpotifyPlayer from './components/SpotifyPlayer'

// Componente interno que tiene acceso a useLocation
function AppContent({ accessToken, userProfile, handleLogout, playlistsSidebarOpen, handleTogglePlaylistsSidebar, playlistsCount }) {
  const location = useLocation()
  const isPlaylistsPage = location.pathname === '/playlists'

  return (
    <div className="app-container">
      <Header
        userProfile={userProfile}
        onLogout={handleLogout}
        showPlaylistsToggle={isPlaylistsPage}
        onTogglePlaylists={handleTogglePlaylistsSidebar}
        playlistsCount={playlistsCount}
      />

      <Routes>
        <Route path="/" element={<Navigate to="/playlists" replace />} />
        <Route
          path="/playlists"
          element={
            <Playlists
              accessToken={accessToken}
              sidebarOpen={playlistsSidebarOpen}
              onToggleSidebar={handleTogglePlaylistsSidebar}
            />
          }
        />
      </Routes>

      <SpotifyPlayer accessToken={accessToken} />
    </div>
  )
}

function App() {
  const CLIENT_ID = '4f77bedaa1074fe9b3a795d923f3de84'
  const REDIRECT_URI = 'http://127.0.0.1:5173/callback'
  const SCOPES = [
    'user-read-private',
    'user-read-email',
    'user-top-read',
    'user-read-recently-played',
    'playlist-read-private',
    'playlist-modify-public',
    'playlist-modify-private',
    'user-modify-playback-state',
    'streaming',
    'user-read-playback-state'
  ].join(' ')

  const [accessToken, setAccessToken] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [playlistsSidebarOpen, setPlaylistsSidebarOpen] = useState(false)
  const [playlistsCount, setPlaylistsCount] = useState(0)

  // Función para generar code verifier y challenge para PKCE
  const generateCodeChallenge = async () => {
    const codeVerifier = generateRandomString(128)
    localStorage.setItem('code_verifier', codeVerifier)

    const data = new TextEncoder().encode(codeVerifier)
    const digest = await window.crypto.subtle.digest('SHA-256', data)
    const codeChallenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')

    return codeChallenge
  }

  const generateRandomString = (length) => {
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    const values = crypto.getRandomValues(new Uint8Array(length))
    return values.reduce((acc, x) => acc + possible[x % possible.length], '')
  }

  // Capturar el código de autorización cuando Spotify redirige de vuelta
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const code = urlParams.get('code')

    if (code) {
      // Intercambiar el código por un access token
      const codeVerifier = localStorage.getItem('code_verifier')

      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: REDIRECT_URI,
        client_id: CLIENT_ID,
        code_verifier: codeVerifier
      })

      fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body
      })
        .then(response => response.json())
        .then(data => {
          if (data.access_token) {
            setAccessToken(data.access_token)
            localStorage.setItem('spotify_token', data.access_token)
            // Limpiar la URL
            window.history.replaceState({}, document.title, '/')
          }
        })
        .catch(error => console.error('Error:', error))
    } else {
      // Verificar si hay un token guardado
      const savedToken = localStorage.getItem('spotify_token')
      if (savedToken) {
        setAccessToken(savedToken)
      }
    }
  }, [])

  const handleSpotifyLogin = async () => {
    const codeChallenge = await generateCodeChallenge()
    const authUrl = `https://accounts.spotify.com/authorize?client_id=${CLIENT_ID}&response_type=code&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&scope=${encodeURIComponent(SCOPES)}&code_challenge_method=S256&code_challenge=${codeChallenge}`
    window.location.href = authUrl
  }

  const handleLogout = () => {
    setAccessToken(null)
    setUserProfile(null)
    localStorage.removeItem('spotify_token')
  }

  // Obtener datos del perfil del usuario
  useEffect(() => {
    if (accessToken) {
      fetch('https://api.spotify.com/v1/me', {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      })
        .then(response => response.json())
        .then(data => {
          setUserProfile(data)
        })
        .catch(error => console.error('Error fetching profile:', error))
    }
  }, [accessToken])

  const handleTogglePlaylistsSidebar = (value) => {
    setPlaylistsSidebarOpen(typeof value === 'boolean' ? value : !playlistsSidebarOpen)
  }

  // Función para actualizar el contador de playlists desde el componente Playlists
  useEffect(() => {
    if (accessToken) {
      fetch('https://api.spotify.com/v1/me/playlists?limit=1', {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      })
        .then(response => response.json())
        .then(data => {
          setPlaylistsCount(data.total || 0)
        })
        .catch(error => console.error('Error fetching playlists count:', error))
    }
  }, [accessToken])

  // Si ya está autenticado, mostrar algo diferente
  if (accessToken) {
    return (
      <Router>
        <AppContent
          accessToken={accessToken}
          userProfile={userProfile}
          handleLogout={handleLogout}
          playlistsSidebarOpen={playlistsSidebarOpen}
          handleTogglePlaylistsSidebar={handleTogglePlaylistsSidebar}
          playlistsCount={playlistsCount}
        />
      </Router>
    )
  }

  return (
    <div className="landing-container">
      <div className="content">
        <div className="logo-container">
          <svg className="spotify-icon" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
          </svg>
        </div>

        <h1 className="title">Diogify</h1>
        <p className="subtitle">Descubre tu música de una forma única</p>

        <button className="spotify-button" onClick={handleSpotifyLogin}>
          <svg className="button-icon" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
          </svg>
          Conectar con Spotify
        </button>

        <p className="info-text">
          Conecta tu cuenta de Spotify para ver tus estadísticas y descubrir nueva música
        </p>
      </div>
    </div>
  )
}

export default App