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

## Modelo de datos (`profiles`, `trips`, `trip_members` y `budget_blocks` creadas; el resto, propuesta para la fase 4)

| Tabla            | Para qué                              | Campos clave                                                                                                                                   |
| ---------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`       | Datos públicos del usuario            | `id` (= `auth.users.id`), `display_name`, `avatar_url`, `preferred_language`, `preferred_currency`                                             |
| `trips`          | Un viaje                              | `id`, `name`, `destination_name`, `country_code`, `lat`, `lng`, `start_date`, `end_date`, `currency`, `cover`, `invite_code`, `created_by`     |
| `trip_members`   | Quién participa en cada viaje         | `trip_id`, `user_id`, `role` (`owner`/`member`)                                                                                                |
| `budget_blocks`  | Bloques de presupuesto                | `id`, `trip_id`, `name`, `category` (lodging, transport, food, activities, shopping, other), `amount_minor`, `position`                        |
| `expenses`       | Un gasto                              | `id`, `trip_id`, `block_id` (nullable), `paid_by`, `amount_cents`, `is_shared`, `split_mode` (equal/percent/amount), `description`, `spent_at` |
| `expense_shares` | Cuánto le toca a cada uno de un gasto | `expense_id`, `user_id`, `share_cents`                                                                                                         |
| `receipts`       | Fotos de tickets (fase 6)             | `id`, `trip_id`, `storage_path`, `parsed_items` (jsonb)                                                                                        |

Relaciones: un `trip` tiene muchos `trip_members`, `budget_blocks` y `expenses`. Un `expense` tiene muchos `expense_shares`.

**Regla de oro de RLS:** un usuario solo puede leer/escribir filas de viajes donde existe `trip_members(trip_id, auth.uid())`.

**Dinero:** todos los importes son `bigint` en unidades mínimas de la moneda del viaje (`amount_minor`), con `check` de rango.
La suma de `expense_shares.share_cents` de un gasto debe ser igual a `expenses.amount_cents`.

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
