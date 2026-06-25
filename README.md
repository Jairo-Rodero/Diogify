# Diogify

Gestor de playlists de Spotify con recomendaciones por IA, edición drag & drop entre múltiples playlists y reproductor integrado.

## Características

- **Gestión de playlists** — visualiza, edita y organiza tus playlists de Spotify en un mismo lugar
- **Drag & Drop** — mueve canciones entre playlists arrastrándolas
- **Recomendaciones con IA** — sugerencias de canciones generadas por LLaMA 3.3 (Groq) basadas en el contenido de tu playlist
- **Reproductor integrado** — reproduce canciones directamente desde la app vía Spotify Web Playback SDK
- **Sin backend** — autenticación OAuth 2.0 PKCE completamente en el cliente

## Tech Stack

- **React 19** + **Vite**
- **Spotify Web API** + **Spotify Web Playback SDK**
- **Groq SDK** (LLaMA 3.3 70B) para recomendaciones
- **@dnd-kit** para drag & drop

## Requisitos

- Cuenta de Spotify **Premium** (necesario para el reproductor web)
- API Key de [Groq](https://console.groq.com)
- App registrada en [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)

## Instalación

```bash
# Clonar el repositorio
git clone git@github.com:Jairo-Rodero/Diogify.git
cd Diogify

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Edita .env con tu API key de Groq
```

En `src/App.jsx` añade tus credenciales de Spotify:

```js
const CLIENT_ID = 'tu_spotify_client_id'
const REDIRECT_URI = 'http://localhost:5173'
```

En tu app de Spotify Developer Dashboard añade `http://localhost:5173` como Redirect URI.

```bash
# Iniciar en desarrollo
npm run dev
```

## Variables de entorno

| Variable | Descripción |
|---|---|
| `VITE_GROQ_API_KEY` | API key de Groq para las recomendaciones IA |
