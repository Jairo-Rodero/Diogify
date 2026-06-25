# PROJECT.md — Diogify

## Descripción general

Aplicación web de gestión de playlists de Spotify. Permite al usuario visualizar, organizar y editar múltiples playlists de forma simultánea desde una sola interfaz, con funcionalidades que el cliente oficial de Spotify no ofrece: drag & drop entre playlists, recomendaciones generadas por IA (Groq), y un player web integrado.

## Stack técnico

| Capa | Tecnología |
|------|-----------|
| Frontend framework | React 19 |
| Bundler | Vite 7 |
| Routing | react-router-dom v7 |
| Autenticación y datos | Spotify Web API (OAuth 2.0 PKCE) |
| Player | Spotify Web Playback SDK |
| Recomendaciones IA | Groq SDK (modelo llama-3.3-70b-versatile) |
| Drag & Drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Estilos | CSS plano co-localizado por componente (sin CSS Modules, sin framework UI) |
| Estado | `useState` local por componente (sin Context ni Zustand) |
| Lenguaje | JavaScript (JSX) |

## Funcionalidades core

### Implementadas
- [x] Autenticación con Spotify via OAuth 2.0 PKCE
- [x] Sidebar con listado completo de playlists del usuario (paginación automática)
- [x] Vista en cuadrícula de múltiples playlists seleccionadas simultáneamente
- [x] Drag & Drop de canciones entre playlists (copia la canción, no la mueve)
- [x] Edición del nombre de playlist (inline, guardado en API)
- [x] Sistema de recomendaciones por IA: Groq genera sugerencias → se verifican en Spotify Search
- [x] Parámetros de audio para filtrar recomendaciones (energía, mood, bailabilidad, acústica, tempo, texto libre)
- [x] Búsqueda de canciones para añadir a una playlist
- [x] Filtro de canciones dentro de una playlist abierta
- [x] Eliminación de canciones de una playlist
- [x] Crear nueva playlist (modal con nombre y descripción)
- [x] Player de Spotify integrado en el footer (Spotify Web Playback SDK)
- [x] Header con perfil de usuario, avatar y logout

### Futuras / no implementadas
- [ ] Mover canciones (en vez de copiar) con drag & drop
- [ ] Deduplicador de canciones entre playlists
- [ ] Merge de playlists
- [ ] Exportar/importar estructura de playlists
- [ ] Historial de cambios (undo/redo)
- [ ] Editar descripción de playlist
- [ ] Editar portada de playlist (`ugc-image-upload`)

## Arquitectura de componentes

```
App (auth state, PKCE flow, token management)
└── Router
    └── AppContent
        ├── Header (avatar, nombre, email, logout, toggle sidebar móvil)
        ├── Routes
        │   └── /playlists → Playlists
        │       ├── sidebar: lista navegable con selección múltiple
        │       │   └── botón crear playlist → modal
        │       └── main: cuadrícula de playlists seleccionadas
        │           └── PlaylistCard (×N)
        │               ├── encabezado: portada, nombre editable
        │               ├── panel de parámetros de audio (Filtros)
        │               ├── panel de recomendaciones Groq (Sugeridas)
        │               ├── búsqueda para agregar canciones (Spotify Search)
        │               ├── filtro de canciones existentes
        │               └── TrackItem (draggable, playable, deletable)
        └── SpotifyPlayer (footer fijo, solo visible cuando hay reproducción activa)
```

## Spotify Web API — Endpoints utilizados

```
GET  /me                          → perfil del usuario
GET  /me/playlists                → playlists del usuario (paginado, loop hasta traer todas)
GET  /playlists/{id}/tracks       → tracks de una playlist (limit=100)
POST /playlists/{id}/tracks       → añadir track
DELETE /playlists/{id}/tracks     → eliminar track
PUT  /playlists/{id}              → editar nombre
GET  /search?type=track           → buscar canciones para añadir / verificar recomendaciones
POST /users/{id}/playlists        → crear nueva playlist
```

> **Nota:** El endpoint `/recommendations` de Spotify **no se usa**. Las recomendaciones las genera Groq (LLM) y luego se verifican contra Spotify Search.

## Spotify Web Playback SDK

Se carga dinámicamente via `<script>` en `SpotifyPlayer.jsx`. Crea un dispositivo virtual "Diogify Web Player" que aparece en la lista de dispositivos de Spotify. El `deviceId` se expone en `window.spotifyDeviceId` para que `TrackItem` pueda iniciar reproducción.

## Flujo de autenticación

- Tipo: **OAuth 2.0 Authorization Code with PKCE**
- `code_verifier` generado con `crypto.getRandomValues`, almacenado en `localStorage`
- Scopes utilizados:
  - `user-read-private`
  - `user-read-email`
  - `user-top-read`
  - `user-read-recently-played`
  - `playlist-read-private`
  - `playlist-modify-public`
  - `playlist-modify-private`
  - `user-modify-playback-state`
  - `streaming`
  - `user-read-playback-state`
- Token almacenado en `localStorage` como `spotify_token`
- **Sin refresh automático** (si el token expira hay que volver a hacer login)

## Convenciones de código

- Componentes en `PascalCase`
- CSS co-localizado con su componente (`ComponentName.css`)
- Lógica de Groq encapsulada en `src/services/groqService.js`
- Sin hooks personalizados por ahora; lógica de estado en el propio componente

## Estructura de directorios

```
src/
├── components/
│   ├── Card.jsx / Card.css           ← componente genérico (poco usado)
│   ├── Header.jsx / Header.css
│   ├── PlaylistCard.jsx / PlaylistCard.css
│   ├── SpotifyPlayer.jsx / SpotifyPlayer.css
│   └── TrackItem.jsx / TrackItem.css
├── pages/
│   ├── Home.jsx                      ← sin uso activo (redirige a /playlists)
│   ├── Playlists.jsx
│   └── Playlists.css
├── services/
│   └── groqService.js               ← llama a Groq, retorna recomendaciones
├── App.jsx / App.css
├── main.jsx
└── index.css
```

## Variables de entorno

```env
VITE_GROQ_API_KEY=
```

> **Deuda técnica:** `CLIENT_ID` y `REDIRECT_URI` de Spotify están hardcodeados en `App.jsx` en lugar de estar en `.env`.

## Consideraciones de rendimiento

- Playlists: se paginan automáticamente con un `while (url)` hasta traer todas
- Tracks: se cargan de 100 en 100 (sin paginación adicional por playlist — las playlists de >100 canciones se truncan)
- Sin virtualización de listas largas
- Sin throttle explícito en llamadas a la API de Spotify

## Estado actual del proyecto

Funcionalidades core **sustancialmente implementadas**: autenticación, gestión multi-playlist, drag & drop, recomendaciones IA, player integrado. Pendiente refinamiento visual y las features listadas como futuras.
