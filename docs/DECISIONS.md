# Decisiones técnicas

Formato: qué elegimos, qué alternativas había y por qué. Útil para preparar entrevistas.

---

## 001 — Expo SDK 58 + Expo Go (sin development build)

- **Elegido:** Expo SDK 58, todo compatible con Expo Go.
- **Alternativas:** development build (`expo-dev-client`), React Native CLI.
- **Por qué:** sin Mac ni cuenta de pago de Apple no se puede instalar un build propio en el iPhone. Expo Go permite probar al instante escaneando un QR.
  Coste: solo se pueden usar librerías cuyo código nativo ya viene en Expo Go (p. ej., nada de Mapbox nativo).

## 002 — Rutas en `src/app/` en vez de `app/`

- **Elegido:** `src/app/`.
- **Alternativas:** `app/` en la raíz.
- **Por qué:** es el estándar de la plantilla de SDK 58. Todo el código queda en `src/` y la configuración (`app.json`, `package.json`…) fuera, más ordenado.

## 003 — Importes en enteros (céntimos)

- **Elegido:** guardar `amount_cents` como entero (`bigint` en Postgres).
- **Alternativas:** `number` decimal, tipo `numeric` en Postgres, librerías tipo decimal.js.
- **Por qué:** en JavaScript `0.1 + 0.2 = 0.30000000000000004`. Con enteros las sumas son exactas; solo se formatea a decimal al mostrar.

## 004 — i18n con claves tipadas

- **Elegido:** i18next + react-i18next + expo-localization, con tipos generados desde `es.json`.
- **Alternativas:** i18n-js, Lingui, textos sin traducir.
- **Por qué:** i18next es el estándar del ecosistema React. Tipar las claves hace que una clave mal escrita sea un error de compilación. Un test comprueba que los 3 idiomas tienen las mismas claves.

## 005 — Calidad: ESLint (config de Expo) + Prettier + TS estricto

- **Elegido:** `eslint-config-expo` + Prettier como regla de ESLint; `strict` + `noUncheckedIndexedAccess`.
- **Por qué:** `noUncheckedIndexedAccess` obliga a tratar `array[i]` como posible `undefined`, que es justo el tipo de bug que aparece al repartir gastos entre listas de personas.
  `npm run check` lanza todo junto antes de cada commit.

## 006 — Tests con Jest (`jest-expo`) importando de `@jest/globals`

- **Por qué:** `jest-expo` ya trae la configuración para React Native. TypeScript 6 no carga los tipos globales de Jest por defecto, así que se importan explícitamente (`describe`, `it`, `expect`). Así queda claro de dónde vienen.

## 007 — Globo 3D con WebView + globe.gl (pendiente de validar en fase 5)

- **Propuesto:** `react-native-webview` + `globe.gl` (three.js) en nativo; en web, el mismo HTML directamente.
- **Alternativas:** `expo-gl` + three.js nativo, Mapbox (requiere development build ❌), imagen 2D animada.
- **Por qué:** WebView está incluido en Expo Go y reutiliza el mismo código en web. Se validará el rendimiento en el iPhone.

## 008 — Permisos de Claude sobre `.env`

- **Elegido:** lista explícita de `deny` (`.env`, `.env.local`, `.env.production`…).
- **Por qué:** en Claude Code `deny` tiene prioridad sobre `allow`; un patrón `.env.*` bloquearía también `.env.example`.

## 009 — Dirección visual "Vuelo nocturno" (dark-first)

- **Elegido:** dirección C de 3 propuestas: fondo nocturno, Tierra real (NASA Blue Marble), ámbar + verde aurora, cristal.
- **Alternativas:** A "Sello de pasaporte" (papel, billetes, sin sombras) y B "Postal de verano" (pop, pegatinas).
- **Por qué:** el momento "wow" es el globo girando; sobre fondo oscuro con luces es donde más impacta en vídeo.
  Coste: hace falta un modo claro más adelante (fase 7). Todos los colores están en un único archivo para facilitarlo.

## 010 — Iconos: Lucide

- **Elegido:** `lucide-react-native` (usa `react-native-svg`, incluido en Expo Go).
- **Alternativas:** Phosphor, SF Symbols (`expo-symbols`, solo iOS).
- **Por qué:** trazo fino y uniforme que encaja con "Vuelo nocturno", y funciona igual en iOS, Android y web.

## 011 — Importes en unidades menores según la moneda

- **Elegido:** `toMinorUnits(amount, currency)`: los decimales salen de `Intl.NumberFormat` (EUR: 2, JPY: 0).
- **Por qué:** "céntimos" no vale para todas las monedas: 1500 ¥ no son 150 000 unidades. Así el mismo código sirve para cualquier moneda.

## 012 — Reanimated con `.get()` / `.set()` en vez de `.value`

- **Por qué:** el proyecto usa el React Compiler (activado en la plantilla de SDK 58). Su regla de lint no deja modificar
  `shared.value` dentro de componentes; `.set()` y `.get()` hacen lo mismo y son compatibles con el compilador.
