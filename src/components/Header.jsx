import './Header.css'

function Header({ userProfile, onLogout, showPlaylistsToggle, onTogglePlaylists, playlistsCount }) {
  return (
    <header className="user-header">
      {/* Botón de playlists para móvil */}
      {showPlaylistsToggle && (
        <button
          className="header-playlists-toggle"
          onClick={onTogglePlaylists}
          aria-label="Toggle playlists sidebar"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="6" x2="21" y2="6"/>
            <line x1="3" y1="12" x2="21" y2="12"/>
            <line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
          <span className="playlists-count-badge">{playlistsCount}</span>
        </button>
      )}

      <div className="user-info">
        {userProfile?.images?.[0]?.url ? (
          <img
            src={userProfile.images[0].url}
            alt={userProfile.display_name}
            className="user-avatar"
          />
        ) : (
          <div className="user-avatar-placeholder">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/>
            </svg>
          </div>
        )}
        <div className="user-details">
          <h2 className="user-name">{userProfile?.display_name || 'Usuario'}</h2>
          <p className="user-email">{userProfile?.email}</p>
        </div>
      </div>
      <button className="logout-button" onClick={onLogout}>
        Cerrar sesión
      </button>
    </header>
  )
}

export default Header
