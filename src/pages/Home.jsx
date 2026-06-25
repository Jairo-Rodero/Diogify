import { useNavigate } from 'react-router-dom'
import Card from '../components/Card'

function Home() {
  const navigate = useNavigate()

  return (
    <main className="main-content">
      <h1 className="menu-section-title">¿Qué quieres hacer hoy?</h1>

      <div className="menu-grid">
        <Card
          title="Explorar nueva música"
          description="Descubre artistas, canciones y géneros basados en tus gustos musicales"
          icon={
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
            </svg>
          }
          onClick={() => console.log('Explorar música')}
        />

        <Card
          title="Gestión de playlists"
          description="Crea, edita y organiza tus playlists de Spotify de forma inteligente"
          icon={
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z"/>
            </svg>
          }
          onClick={() => navigate('/playlists')}
        />
      </div>
    </main>
  )
}

export default Home
