# Arquitectura

## Estructura de carpetas

```
tripsplit/
├── src/
│   ├── app/            # Rutas de Expo Router. SOLO rutas: cada archivo es una pantalla.
│   ├── components/     # UI reutilizable (botón, tarjeta, cabecera…)
│   ├── features/       # Lógica por funcionalidad: trips/, budget/, expenses/, auth/…
│   │                   #   cada una con sus hooks, queries, esquemas Zod y componentes propios
│   ├── theme/          # Sistema de diseño: tokens de color, tipografía, espaciado, radios, sombras, motion
│   ├── i18n/           # Configuración de i18next + locales/{es,en,ca}.json
│   └── lib/            # Utilidades sin UI: dinero, fechas, cliente de Supabase…
├── supabase/
│   ├── migrations/     # Migraciones SQL versionadas (única forma de cambiar la BD)
│   └── functions/      # Edge Functions (llamada a la IA) — fase 6
├── assets/             # Iconos, splash, fuentes locales
└── docs/               # El "cerebro" del proyecto
```

## Modelo de datos (todas creadas salvo `receipts`, fase 6)

| Tabla            | Para qué                              | Campos clave                                                                                                                                                           |
| ---------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`       | Datos públicos del usuario            | `id` (= `auth.users.id`), `display_name`, `avatar_url`, `preferred_language`, `preferred_currency`                                                                     |
| `trips`          | Un viaje                              | `id`, `name`, `destination_name`, `country_code`, `lat`, `lng`, `start_date`, `end_date`, `currency`, `cover`, `invite_code`, `created_by`                             |
| `trip_members`   | Quién participa en cada viaje         | `trip_id`, `user_id`, `role` (`owner`/`member`)                                                                                                                        |
| `budget_blocks`  | Bloques de presupuesto                | `id`, `trip_id`, `name`, `category` (lodging, transport, food, activities, shopping, other), `amount_minor`, `position`                                                |
| `expenses`       | Un gasto                              | `id`, `trip_id`, `block_id`, `paid_by`, `description`, `amount_minor` + `currency` (ticket), `trip_amount_minor` + `rate` (moneda del viaje), `split_mode`, `spent_on` |
| `expense_shares` | Cuánto le toca a cada uno de un gasto | `expense_id`, `user_id`, `share_minor` (moneda del viaje), `weight` (lo que se escribió: 1, puntos básicos o importe)                                                  |
| `receipts`       | Fotos de tickets (fase 6)             | `id`, `trip_id`, `storage_path`, `parsed_items` (jsonb)                                                                                                                |

Relaciones: un `trip` tiene muchos `trip_members`, `budget_blocks` y `expenses`. Un `expense` tiene muchos `expense_shares`.

**Regla de oro de RLS:** un usuario solo puede leer/escribir filas de viajes donde existe `trip_members(trip_id, auth.uid())`.

**Dinero:** todos los importes son `bigint` en unidades mínimas de la moneda del viaje (`amount_minor`), con `check` de rango.
La suma de `expense_shares.share_minor` de un gasto es siempre igual a `expenses.trip_amount_minor` (lo comprueba la BD).

## Flujo de datos

```
Pantalla (src/app) → hook de feature (TanStack Query) → cliente Supabase → PostgreSQL (con RLS)
                                    ↑                                           │
                                    └──── Supabase Realtime (invalida caché) ───┘
```

- **Datos del servidor**: TanStack Query (caché, reintentos, estados de carga).
- **Tiempo real**: `RealtimeSync` (en `_layout.tsx`) escucha cambios en `trips`, `trip_members` y `budget_blocks`
  e invalida las queries `['trips', …]`. Realtime aplica la RLS: cada uno solo recibe sus viajes.
- **Estado local de UI**: `useState`; Zustand solo si algo se comparte entre pantallas y no viene del servidor.
- **Validación**: esquemas Zod en `src/features/*/schemas.ts`, usados en formularios y al leer datos.
- **IA**: la app llama a una Edge Function de Supabase; la clave de la IA solo vive en los secrets de la función.
- **Preferencias** (idioma, moneda): store de Zustand guardado en el móvil (`src/features/settings/`). Con sesión,
  se guardan también en `profiles` y el perfil manda al iniciar sesión (`PreferencesSync`).

## Autenticación (fase 2)

```
_layout.tsx
 └─ QueryClientProvider → AuthProvider (sesión de Supabase en React)
     └─ RootNavigator
         ├─ Stack.Protected guard = (modo demo || sesión)  → index, settings
         └─ Stack.Protected guard = !(…)                    → sign-in
```

- `src/lib/env.ts` valida las variables públicas con Zod. Sin claves → `supabase = null` → **modo demo**.
- `src/lib/supabase.ts` crea el único cliente: sesión en AsyncStorage, refresco del token solo con la app en primer plano.
- `src/features/auth/` — `schemas.ts` (Zod), `api.ts` (signIn/signUp/signOut con errores traducidos), `auth-provider.tsx`.
- Al registrarse, el trigger `on_auth_user_created` crea la fila en `profiles` con el nombre elegido.
- Los tipos de la base de datos (`src/lib/database.types.ts`) se generan desde la BD real con `npm run db:types`.

## Viajes (fase 3)

```
src/app/index.tsx             Home: globo + tarjetas (useTrips)
src/app/trips/new.tsx         Modal: crear viaje (TripForm)
src/app/trips/[id].tsx        Detalle: portada, presupuesto, bloques, personas, invitar
src/app/trips/[id]/edit.tsx   Modal: editar / borrar (solo owner)
src/app/trips/[id]/block.tsx  Modal: crear / editar / borrar bloque (?blockId=)
src/app/join.tsx              Modal: unirse con código (RPC join_trip)
```

- `src/features/trips/`: `schemas.ts` (Zod de formularios y filas), `api.ts` (Supabase + errores con clave i18n),
  `use-trips.ts` (TanStack Query), `realtime-sync.tsx`, `trip-form.tsx`.
- Una sola consulta trae el viaje con sus miembros (con sus nombres) y sus bloques: PostgREST sigue las claves foráneas.
- `src/features/destinations/`: buscador con la API de geocodificación de Open-Meteo (sin clave), con debounce y caché.
- El globo recibe los destinos nuevos con `setPoints` sin recargar la página.

## Gastos y saldos (fase 4)

```
src/app/trips/[id]/expense.tsx     Modal: crear / editar / borrar gasto (?expenseId=)
src/features/expenses/
  split.ts, settle-up.ts           Lógica pura: repartos sin perder céntimos y mínimo de transferencias
  build-shares.ts                  Formulario → partes en la moneda del viaje (+ peso para poder editar)
  split-state.ts, split-editor.tsx Estado y UI del reparto (iguales / % / importes)
  trip-expenses.tsx                Sección del viaje: añadir, saldos, "para quedar en paz", lista
  api.ts, use-expenses.ts          Supabase (RPC save_expense) + TanStack Query
src/features/rates/                Tipos de cambio del BCE (Frankfurter) + <ConvertedAmount>
```

**Un gasto en otra moneda** (100 USD en un viaje en euros):

1. Se busca el cambio del día del gasto (`useRate`, caché de 12 h).
2. `trip_amount_minor = convertMinor(amount_minor, USD, EUR, rate)`.
3. El reparto se calcula en la moneda del ticket y se lleva a euros con `splitProportionally`, que mantiene las
   proporciones y suma exactamente el total convertido.
4. Se guardan el importe original, el convertido y el cambio usado: el saldo no cambia aunque el euro suba mañana.

## Ticket con IA (fase 6)

```
App                                   Edge Function scan-receipt                Claude
pickReceiptPhoto() ── base64 ──▶ withSupabase({auth:'user'})
                                  · trip visible por RLS? (si no, 404)
                                  · < 30 escaneos en 24 h? (si no, 429)
                                  · insert receipt_scans
                                  · messages.create(imagen + JSON Schema) ──▶ claude-opus-5-5
                                  ◀────────────── JSON validado con Zod ◀────
toReceiptLines → asignar avatares → totalsByPerson → buildShares → save_expense
```

## Tema (fase 7)

`src/theme/theme-preference(.web).ts` lee la preferencia de forma síncrona; `colors.ts` elige la paleta
(`dark` / `light`) y el acento al arrancar. Ajustes → Apariencia guarda y llama a `reloadAppAsync()`.
