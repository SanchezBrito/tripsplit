# Diseño — "Vuelo nocturno"

La Tierra real (imágenes de satélite NASA Blue Marble) flotando en un cielo nocturno. Los destinos brillan en
ámbar como luces de ciudad, las rutas se dibujan en verde aurora y la interfaz son paneles de cristal.
Cinematográfica y premium: **el globo es el protagonista**, todo lo demás acompaña.

Boceto de las 3 direcciones (elegida la C): https://claude.ai/artifact/7ohrBCxbtAEUTpDZ6TzZt8

## Reglas

1. **Solo tokens de `src/theme/`.** Nada de hex, tamaños de fuente ni espaciados sueltos en los componentes.
   Excepción: un ajuste óptico local, con un comentario que explique por qué.
2. **Una acción principal por pantalla** con el botón `primary` (ámbar con brillo). El resto, `glass`.
3. **Nada de sombras grises.** La profundidad viene de los bordes de cristal; lo importante brilla (`shadows.glow`).
4. **Todo lo que se toca reacciona**: usar `PressableScale` (encoge con muelle + vibración). Nunca un `Pressable` desnudo.
5. **Textos con `<Text variant="…">`** de `@/components/text`, nunca el `Text` de React Native directamente.
6. **Iconos solo de Lucide**, trazo 1,5 (2–2,2 sobre ámbar). Las banderas son contenido, no iconos de interfaz.
7. **Accesibilidad**: zonas táctiles de 44 px mínimo, `accessibilityLabel` en botones solo-icono, contraste AA.

## Tokens

### Color (`colors.ts`)

| Token                   | Valor                 | Uso                                      |
| ----------------------- | --------------------- | ---------------------------------------- |
| `background`            | `#0C1A2B` Noche       | Fondo de todas las pantallas             |
| `backgroundDeep`        | `#08121F`             | Zonas más profundas (detrás del globo)   |
| `surface`               | `#1E3352` Cabina      | Superficies opacas, avatar "+N"          |
| `glass` / `glassBorder` | blanco 6 % / 14 %     | Tarjetas y botones secundarios           |
| `textPrimary`           | `#EAF0F7` Luna        | Texto principal                          |
| `textSecondary`         | `#8FA3BA` Niebla      | Texto secundario (contraste 6,5:1)       |
| `accent` / `onAccent`   | `#FFB547` / `#0C1A2B` | Acción principal, progreso, destinos     |
| `route`                 | `#7BE0C3` Aurora      | Rutas en el globo, éxito                 |
| `danger`                | `#FF7A6B`             | Presupuesto superado, borrar             |
| `avatars`               | 5 colores             | Fondo de avatar, fijo por usuario (hash) |

Modo claro: pendiente (fase 7). Todos los colores viven en `colors.ts` para que el cambio toque un solo archivo.

### Tipografía (`typography.ts`)

- **Syne** (700, 800): títulos y cifras. Geométrica y ancha, con aire editorial.
- **Manrope** (400, 500, 700): texto, etiquetas y botones.

| Variante        | Fuente      | Tamaño / línea |
| --------------- | ----------- | -------------- |
| `hero`          | Syne 800    | 52 / 56        |
| `display`       | Syne 800    | 34 / 38        |
| `title`         | Syne 700    | 22 / 28        |
| `headline`      | Syne 700    | 18 / 24        |
| `body`          | Manrope 500 | 16 / 22        |
| `bodyStrong`    | Manrope 700 | 16 / 22        |
| `label`         | Manrope 700 | 15 / 20        |
| `caption`       | Manrope 500 | 13 / 18        |
| `captionStrong` | Manrope 700 | 13 / 18        |

Las fuentes son archivos estáticos por peso: el peso se elige con `fontFamily`, nunca con `fontWeight`.

### Espaciado, radios, tamaños

- **Espaciado** (rejilla de 4): `xs 4 · sm 8 · md 12 · lg 16 · xl 20 · xxl 24 · xxxl 32 · huge 48`. Margen de pantalla: `xl` (20).
- **Radios**: `sm 8` · `md 14` (botones) · `lg 22` (tarjetas) · `full` (avatares, píldoras). Siempre con `borderCurve: 'continuous'`.
- **Tamaños**: zona táctil 44, iconos 16/21/24, avatares 26/44, barra de progreso 4.

### Brillos (`shadows.ts`)

`glow` (botón principal), `glowTight` (barra de progreso), `atmosphere` (halo verde del globo).

### Movimiento (`motion.ts`)

- Duraciones: `fast 150` (pulsar) · `base 250` (entrar/salir) · `slow 400` (paneles) · `flight 1200` (giro del globo).
- Muelles: `press` (rápido, para pulsaciones) y `gentle` (suave, para entradas).
- `pressScale 0.96` y `stagger 60 ms` entre elementos de una lista.
- Reanimated respeta "Reducir movimiento" del sistema por defecto.

## Modo claro y acento (fase 7)

- **Vuelo de día:** fondo `#F4F7FB`, texto `#0C1A2B`, secundario `#4E6278`, cristal negro al 5 %, aurora `#13866A`,
  peligro `#C8412F`. Las portadas de viaje siguen siendo nocturnas.
- **Acentos:** Luz de ciudad `#FFB547`, Aurora `#7BE0C3`, Coral `#FF8A7A`, Cielo `#9DB8FF`, Rosa `#F4A6C6`.
  `accent` para rellenos; `accentText` (tono oscuro en modo claro) para textos e iconos.
- Los brillos (`shadows.glow`) y los anillos del globo usan el acento elegido.

## Componentes (`src/components/`)

| Componente              | Para qué                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| `Text`                  | Todo el texto, con `variant` y `color` opcional                                                        |
| `PressableScale`        | Base de todo lo pulsable: escala con muelle + haptics                                                  |
| `Button`                | Variantes `primary` / `glass`, tamaños `md` / `lg`, icono, `loading` (el texto "respira", sin spinner) |
| `SegmentedControl`      | Opciones excluyentes con una píldora de cristal que se desliza                                         |
| `TextField`             | Label + campo de cristal, icono que se ilumina al enfocar, `trailing`                                  |
| `TripCover`             | Arte SVG de fondo de un viaje (5 portadas con la paleta)                                               |
| `CoverPicker`           | Tira de miniaturas de portada; la elegida con marco ámbar                                              |
| `DateRangePicker`       | Calendario mensual: primer toque ida, segundo vuelta; banda de cristal                                 |
| `ChoiceChips`           | Píldoras con icono; la elegida en ámbar (categorías)                                                   |
| `Skeleton`              | Placeholders que "respiran" mientras cargan los datos                                                  |
| `ScreenHeader`          | Título grande + botón cerrar (modal) o volver                                                          |
| `EdgeFade`              | Funde el borde inferior de una imagen (el globo) con la noche                                          |
| `IconButton`            | Botón cuadrado solo-icono (`glass` / `accent`), label obligatorio                                      |
| `Avatar`, `AvatarStack` | Iniciales sobre color estable; pila con "+N"                                                           |
| `ProgressBar`           | Gastado / previsto; en rojo si se pasa del presupuesto                                                 |
| `TripCard`              | Bandera, nombre, fechas, participantes y progreso del presupuesto                                      |
| `HomeHeader`            | Cuenta, amigos, añadir gente y crear viaje                                                             |
| `Flag`                  | Bandera pequeña (emoji por código ISO; senyera dibujada en SVG)                                        |
| `ListGroup`             | Panel de cristal con filas separadas por líneas finas (estilo iOS)                                     |
| `Disclosure`            | Fila desplegable (acordeón) con valor actual y flecha animada                                          |
| `OptionList`            | Lista de opciones de selección única con check, dentro de un desplegable                               |

## Patrones

- **Ajustes y formularios largos**: `ListGroup` + `Disclosure` (solo un desplegable abierto a la vez) en vez de mostrar
  todas las opciones de golpe. Elegir una opción cierra el desplegable.
- **Banderas**: junto a idiomas, monedas y destinos. En web sobre Windows los emoji de bandera se ven como letras
  ("ES"): es una limitación de Windows, no de la app.

## Patrones añadidos (062)

- **Pestañas de pantalla** (`trip-screen/trip-tabs.tsx`): fila con scroll lateral, píldora de cristal que se desliza
  con `motion.spring.press`. Cambiar de pestaña es instantáneo.
- **Botón flotante** (`add-expense-fab.tsx`): ámbar con `shadows.glow`, abajo a la derecha; se pliega a solo el
  icono al hacer scroll hacia abajo. Una sola acción principal por pantalla: si hay FAB, no hay otro botón ámbar.
- **`AnimatedNumber`**: para importes y porcentajes que cambian por una acción del usuario. No cuenta al aparecer.
- **`SwipeRow`**: acciones rápidas al deslizar una fila (neutra en `surface`, destructiva en `danger`); siempre con
  `accessibilityActions` equivalentes.
- **Selectores de toque único**: `PeoplePicker` (avatares, uno o varios) y `CategoryPicker` (iconos redondos; el
  elegido se rellena de ámbar).
