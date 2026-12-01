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

## Modelo de datos (propuesta, se concreta en fases 2-4)

| Tabla            | Para qué                              | Campos clave                                                                                                                                   |
| ---------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`       | Datos públicos del usuario            | `id` (= `auth.users.id`), `display_name`, `avatar_url`                                                                                         |
| `trips`          | Un viaje                              | `id`, `name`, `country_code` (ISO 3166-1), `lat`, `lng`, `start_date`, `end_date`, `currency` (ISO 4217), `created_by`                         |
| `trip_members`   | Quién participa en cada viaje         | `trip_id`, `user_id`, `role` (`owner`/`member`)                                                                                                |
| `budget_blocks`  | Bloques de presupuesto                | `id`, `trip_id`, `kind` (flights, lodging, food…, custom), `name`, `icon`, `planned_cents`, `description`                                      |
| `expenses`       | Un gasto                              | `id`, `trip_id`, `block_id` (nullable), `paid_by`, `amount_cents`, `is_shared`, `split_mode` (equal/percent/amount), `description`, `spent_at` |
| `expense_shares` | Cuánto le toca a cada uno de un gasto | `expense_id`, `user_id`, `share_cents`                                                                                                         |
| `receipts`       | Fotos de tickets (fase 6)             | `id`, `trip_id`, `storage_path`, `parsed_items` (jsonb)                                                                                        |

Relaciones: un `trip` tiene muchos `trip_members`, `budget_blocks` y `expenses`. Un `expense` tiene muchos `expense_shares`.

**Regla de oro de RLS:** un usuario solo puede leer/escribir filas de viajes donde existe `trip_members(trip_id, auth.uid())`.

**Dinero:** todos los importes son `bigint` en céntimos, con `check (amount_cents >= 0)`.
La suma de `expense_shares.share_cents` de un gasto debe ser igual a `expenses.amount_cents`.

## Flujo de datos

```
Pantalla (src/app) → hook de feature (TanStack Query) → cliente Supabase → PostgreSQL (con RLS)
                                    ↑                                           │
                                    └──── Supabase Realtime (invalida caché) ───┘
```

- **Datos del servidor**: TanStack Query (caché, reintentos, estados de carga).
- **Tiempo real**: suscripción de Supabase Realtime por viaje → invalida las queries afectadas.
- **Estado local de UI**: `useState`; Zustand solo si algo se comparte entre pantallas y no viene del servidor.
- **Validación**: esquemas Zod en `src/features/*/schemas.ts`, usados en formularios y al leer datos.
- **IA**: la app llama a una Edge Function de Supabase; la clave de la IA solo vive en los secrets de la función.
