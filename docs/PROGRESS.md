# Progreso

## Fase 1 — Setup ✅ (cerrada el 2026-12-01)

- [x] Entorno comprobado (Node 26, npm 11, Git 2.56) y plugins (Expo, Supabase, frontend-design)
- [x] Proyecto Expo SDK 58 + TS + Expo Router, estructura de carpetas
- [x] Git, `.gitignore` con `.env*`, `.env.example`, permisos de Claude
- [x] ESLint + Prettier + TS estricto + Jest (`npm run check`)
- [x] i18n (es, en, ca) con claves tipadas
- [x] Documentos del "cerebro"
- [x] Dirección visual elegida: C "Vuelo nocturno" con la Tierra real
- [x] Sistema de diseño en `src/theme/` + componentes + pantalla de prueba con datos de ejemplo
- [x] Probado en iPhone con Expo Go (cuenta de Expo creada, `npx expo login`)
- [x] Pantalla de Ajustes (tocar el avatar): idioma y moneda preferida, guardados en el móvil
- [x] Ajustes rediseñados con desplegables y banderas; francés añadido (4 idiomas)
- [x] Revisión de seguridad (ver `docs/SECURITY.md`)

## Fase 2 — Auth + Home (Supabase conectado; falta probar registro/login)

- [x] Cliente de Supabase + validación de `.env` con Zod + **modo demo** sin claves
- [x] Migración `profiles` con RLS, permisos por columna y trigger de alta
- [x] Pantalla de entrar / crear cuenta (Zod, errores traducidos, 4 idiomas)
- [x] Rediseño del login: Tierra 3D de héroe, selector deslizante, campos con icono, ver contraseña
- [x] Rutas protegidas (`Stack.Protected`), cerrar sesión en Ajustes
- [x] Home con estado vacío para usuarios reales y datos de ejemplo en modo demo
- [x] Preferencias sincronizadas con el perfil
- [x] Proyecto de Supabase creado, `.env` relleno y migración aplicada (`npx supabase db push --remote`; la CLI 3.x apunta a local por defecto)
- [ ] **Siguiente:** revisar el login nuevo en el iPhone y probar registro + confirmación por email
- [ ] `supabase db advisors` y cerrar la revisión de seguridad de la fase 2

## Fase 3 — Viajes y bloques

- [ ] CRUD compartido y en tiempo real
- [ ] Portada personalizable de cada viaje (foto propia o fondo prediseñado)

## Fase 4 — Gastos y balances

- [x] Lógica de repartos (iguales, porcentajes, importes) y mínimo de transferencias, con tests

- [ ] Conversión a la moneda preferida con Frankfurter (tipos del BCE), guardando el tipo del día del gasto

## Fase 5 — Globo 3D (prototipo hecho)

- [x] Globo `globe.gl` con textura NASA, atmósfera, destinos con anillos ámbar, giro automático y con el dedo
- [x] Al tocar una tarjeta de viaje, el globo vuela hasta el destino
- [ ] **Probar en el iPhone** (rendimiento de WebGL en Expo Go)
- [ ] Buscador de destino al crear viaje + animación de giro (necesita la fase 3)

## Fase 7 — Pulido

- [ ] Color de acento personal y modo claro

Detalle de todas las fases: `docs/PRODUCT.md`.
