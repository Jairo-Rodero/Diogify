# DESIGN.md — Sistema de Diseño: Spotify Playlist Manager

## Dirección estética

**Brutalist UI — Raw Digital Tool**

Esta aplicación es una **herramienta de trabajo**, no un escaparate. El diseño es deliberadamente crudo, funcional y honesto. Sin ornamentos, sin degradados, sin glassmorphism. La estética emana de la estructura misma: bordes visibles, tipografía monoespaciada, contraste extremo y una cuadrícula expuesta.

> Referencia mental: mezcla entre una DAW (Ableton), una terminal de sistema y una publicación de diseño gráfico suizo de los 70.

---

## Paleta de colores

```css
:root {
  /* Backgrounds */
  --color-bg-base:       #0a0a0a;   /* negro casi puro */
  --color-bg-surface:    #111111;   /* superficie de paneles */
  --color-bg-elevated:   #1a1a1a;   /* elementos sobre superficie */
  --color-bg-hover:      #222222;   /* hover state */

  /* Borders */
  --color-border:        #333333;   /* borde estándar */
  --color-border-strong: #555555;   /* borde enfatizado */
  --color-border-accent: #ffffff;   /* borde activo / selected */

  /* Text */
  --color-text-primary:  #f0f0f0;   /* texto principal */
  --color-text-secondary:#888888;   /* texto secundario / metadatos */
  --color-text-muted:    #444444;   /* texto desactivado */
  --color-text-inverse:  #0a0a0a;   /* texto sobre fondo blanco */

  /* Accent — UN SOLO acento, usado con parsimonia */
  --color-accent:        #ffffff;   /* blanco puro como acento */
  --color-accent-green:  #1ed760;   /* verde Spotify, solo para feedback de éxito */
  --color-accent-red:    #e5383b;   /* solo para estados destructivos */

  /* Functional */
  --color-drag-active:   #ffffff22; /* overlay al arrastrar */
  --color-selection:     #ffffff15; /* fila seleccionada */
}
```

**Reglas de color:**
- **Cero degradados** en ningún elemento de la UI
- El verde de Spotify (`#1ed760`) se reserva exclusivamente para confirmaciones (track añadido, guardado correcto)
- Sin sombras decorativas. Si hay sombra, es `box-shadow: 0 0 0 1px var(--color-border)` — un borde simulado
- Los fondos de los paneles se distinguen solo por valor de luminosidad, nunca por hue

---

## Tipografía

```css
:root {
  /* Display: para títulos, nombres de playlist, headers de sección */
  --font-display: 'IBM Plex Mono', 'Courier New', monospace;

  /* Body: para listas de tracks, metadatos, texto de interfaz */
  --font-body: 'IBM Plex Mono', monospace;

  /* O alternativa más agresiva si IBM Plex no está disponible: */
  /* --font-display: 'Space Mono', monospace; */
}
```

**Escala tipográfica:**
```css
--text-xs:   11px;   /* duración, BPM, metadatos mínimos */
--text-sm:   13px;   /* track secondary info, contadores */
--text-base: 15px;   /* texto de interfaz estándar */
--text-md:   18px;   /* nombre de track en detalle */
--text-lg:   24px;   /* nombre de playlist en header */
--text-xl:   36px;   /* títulos de sección principales */
--text-2xl:  56px;   /* display / hero text */
```

**Reglas tipográficas:**
- **Solo fuentes monoespaciadas** en toda la aplicación
- Sin font-weight por encima de `600`. La jerarquía se logra con tamaño y color, no con bold extremo
- `letter-spacing: 0.05em` en todos los textos en mayúsculas
- Nombres de playlist en UPPERCASE en el sidebar y en los headers de panel
- Números (duración, índice de track) alineados a la derecha, siempre en monospace

---

## Espaciado y Layout

```css
:root {
  --space-1:  4px;
  --space-2:  8px;
  --space-3:  12px;
  --space-4:  16px;
  --space-6:  24px;
  --space-8:  32px;
  --space-12: 48px;
  --space-16: 64px;

  /* Layout estructural */
  --sidebar-width:     240px;
  --panel-min-width:   280px;
  --panel-header-h:    64px;
  --track-item-h:      44px;
  --track-item-h-compact: 32px;
}
```

**Reglas de layout:**
- **Grid expuesta**: las líneas divisorias entre paneles son bordes de `1px solid var(--color-border)`, nunca gaps con color de fondo
- Sin `border-radius` en elementos estructurales (paneles, sidebar, headers). `border-radius: 0` por defecto
- `border-radius: 2px` MÁXIMO permitido, solo en tags/badges pequeños
- El padding interno de los paneles sigue múltiplos estrictos del sistema de espaciado
- La cuadrícula del workspace es CSS Grid real con columnas redimensionables

---

## Componentes — Especificaciones

### Sidebar
```
- Fondo: --color-bg-surface
- Borde derecho: 1px solid --color-border
- Playlist items: altura fija --track-item-h
- Estado activo: borde izquierdo 2px solid --color-accent + bg --color-bg-hover
- Sin iconos decorativos innecesarios. Solo texto UPPERCASE y numeración
- Scroll personalizado: scrollbar de 4px, color --color-border
```

### PlaylistPanel
```
- Borde: 1px solid --color-border
- Header: altura --panel-header-h, fondo --color-bg-elevated
- Portada del álbum en el header: 48x48px, sin border-radius, pixelada a propósito
- Nombre playlist: UPPERCASE, --font-display, --text-lg
- Número de tracks y duración total: --text-xs, --color-text-secondary, alineados derecha
```

### TrackItem
```
- Altura: --track-item-h (44px)
- Layout: [índice] [portada 32px] [título + artista] [duración]
- Hover: fondo --color-bg-hover, sin transición de color (instantáneo o 50ms máximo)
- Drag handle: visible siempre en hover, ícono de 6 puntos (⠿), color --color-text-muted
- Estado dragging: outline 1px dashed --color-border-accent en el hueco de destino
- Sin animaciones de entrada/salida de items. La lista es una tabla, no una galería
```

### Botones
```css
/* Estilo base: todos los botones son rectangulares */
.btn {
  border-radius: 0;
  border: 1px solid var(--color-border);
  background: transparent;
  color: var(--color-text-primary);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: var(--space-2) var(--space-4);
  cursor: pointer;
}

/* Variante primaria: inversión de colores */
.btn-primary {
  background: var(--color-text-primary);
  color: var(--color-text-inverse);
  border-color: var(--color-text-primary);
}

/* Sin hover con color. Solo cambio de borde */
.btn:hover {
  border-color: var(--color-border-strong);
}
```

### Panel de Recomendaciones
```
- Aparece como columna derecha adicional, mismo sistema de paneles
- Header diferenciado: texto "RECOMENDACIONES PARA [PLAYLIST_NAME]"
- Los tracks recomendados tienen un badge "ADD" en lugar de número de índice
- Sin thumbnails de artista, solo portada del álbum
```

---

## Animaciones y Motion

**Filosofía: funcional, no decorativo**

- **Permitido**: transiciones de estado de `opacity` y `transform: translateY` para feedback de acción (50–150ms)
- **Permitido**: el cursor cambia a `grabbing` al iniciar drag
- **Prohibido**: animaciones de entrada/página, skeleton loaders animados, efectos parallax, cualquier cosa que retrase la percepción de velocidad
- **Drag & Drop**: sin animaciones de "vuelo". El item desaparece del origen e instantáneamente aparece en el destino al soltar. El placeholder en la lista de destino es una línea de `2px solid --color-accent`

```css
/* La única transición permitida globalmente */
* {
  transition: opacity 80ms linear, border-color 80ms linear;
}
```

---

## Iconografía

- Usar **Lucide React** o iconos SVG inline propios
- Tamaño estándar: `16px × 16px` (stroke-width: 1.5px)
- Color: heredado del texto (`currentColor`)
- Sin iconos con relleno (filled). Solo outline
- Los iconos no sustituyen texto en controles importantes. Siempre acompañados de label o tooltip

---

## Estados de UI

| Estado | Tratamiento visual |
|--------|-------------------|
| Loading | Texto parpadeante `...` (CSS animation) o barra de progreso de 2px en el top del panel |
| Empty state | Texto centrado en monospace: `[ VACÍO ]` o `[ SIN TRACKS ]` |
| Error | Borde del panel en `--color-accent-red`, mensaje inline en rojo |
| Drag over | Borde del panel destino en `--color-accent` (blanco), sin cambio de fondo |
| Selected | `background: var(--color-selection)` + borde izquierdo `2px solid white` |

---

## Lo que NUNCA debe aparecer

- ❌ Degradados de cualquier tipo (`linear-gradient`, `radial-gradient`, `conic-gradient`)
- ❌ Glassmorphism (`backdrop-filter`, `blur`)
- ❌ Sombras decorativas (`box-shadow` con blur alto)
- ❌ `border-radius > 2px` en elementos de UI
- ❌ Fuentes sans-serif o serif (solo monospace)
- ❌ Animaciones de más de 150ms
- ❌ Colores de acento múltiples compitiendo
- ❌ Ilustraciones, emojis o assets decorativos
- ❌ Cards con sombra flotante
- ❌ Fondos de color distintos a la paleta definida

---

## Referentes visuales

- **Ableton Live** (grid funcional, contraste extremo, todo es una herramienta)
- **Typografische Monatsblätter** (revista suiza años 70, tipografía como estructura)
- **Linear.app** (velocidad percibida, sin ornamentos) — pero en monospace y sin color
- **Teenage Engineering OP-1** (interfaz de producto físico aplicada a software)