# TripSplit — instrucciones para Claude

App Expo (iOS/Android/web) para organizar el presupuesto de viajes en grupo y repartir gastos.
Para aprender cómo está hecha: `docs/APRENDER.md` (mantenerla al día al añadir piezas nuevas).
Detalles: `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/DECISIONS.md`.
Reglas generales de Expo: @AGENTS.md

## Al empezar y al acabar

- Al empezar una sesión, lee `docs/PROGRESS.md`.
- Al acabar una tarea, actualiza `docs/PROGRESS.md` (y `docs/DECISIONS.md` si se decidió algo técnico).

## Cómo trabajar con Alex

- Habla en castellano, claro y breve. Código, nombres y commits en inglés.
- Pasos pequeños. Tareas grandes: modo plan y esperar "ok".
- Tras cada paso: 3-5 líneas de qué se hizo y qué conceptos aprender.
- Si Alex tiene que hacer algo (cuentas, claves, QR): parar y dar instrucciones exactas. Nunca inventar claves.

## Stack

Expo SDK 58 (debe funcionar en **Expo Go**: nada que requiera development build) · React Native ·
TypeScript estricto · Expo Router (`src/app/`) · Supabase · TanStack Query · Zustand (solo si hace falta) ·
Zod · i18next · Reanimated · Gesture Handler · Jest.

## Comandos

- `npx expo start` — servidor de desarrollo (QR para Expo Go, `w` para web)
- `npx expo install <pkg>` — SIEMPRE para instalar paquetes (versiones compatibles con el SDK)
- `npm run check` — typecheck + lint + format + tests. Debe pasar antes de cada commit.
- `npm test` · `npm run typecheck` · `npm run lint` · `npm run format`

## Reglas de código

- `src/app/` solo contiene rutas. Componentes en `src/components/`, lógica por funcionalidad en `src/features/<feature>/`.
- Archivos en kebab-case, un export con nombre por componente, `StyleSheet` al final del archivo.
- Tests junto al archivo (`x.ts` + `x.test.ts`), importando de `@jest/globals`.
- Sin comentarios en el código (Alex lo pidió): las explicaciones van en `docs/APRENDER.md` y `docs/DECISIONS.md`.
- Dinero SIEMPRE en enteros (céntimos). Nunca `number` decimal para importes guardados.
- Commits pequeños con Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`).

## i18n

- Ningún texto visible escrito a mano: todo con `t('clave')`.
- Añadir cada clave en `es.json`, `en.json`, `ca.json` y `fr.json` (un test comprueba que coinciden).

## Diseño

- Solo tokens de `src/theme/` (colores, tipografía, espaciado, radios, sombras, animación). Nada de valores sueltos.
- Evitar el look "hecho por IA": nada de degradados morado/azul, fuente Inter, sombras grises genéricas, emojis como iconos.
- Una sola familia de iconos. Microinteracciones con Reanimated + Haptics. Skeletons, no spinners.
- Usar las skills frontend-design y expo (native-ui, animation, design-system) al tocar UI.

## Seguridad (no negociable)

- Nunca leer ni escribir `.env`. Solo `.env.example` sin valores reales.
- `EXPO_PUBLIC_*` es público: solo URL de Supabase y anon/publishable key. Nunca service_role ni claves de IA.
- Claves de IA solo en secrets de Supabase Edge Functions.
- RLS activado en todas las tablas; explicar cada política.
- Cambios de BD solo con migraciones en `supabase/migrations/`.
- Validar entradas con Zod (cliente) + constraints/políticas (BD).
- `/security-review` antes de cerrar cada fase.
