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

## Fase 2 — Auth + Home

- [ ] Login/registro con Supabase y home con tarjetas reales
- [ ] Sincronizar las preferencias (idioma, moneda) con el perfil del usuario

## Fase 3 — Viajes y bloques

- [ ] CRUD compartido y en tiempo real
- [ ] Portada personalizable de cada viaje (foto propia o fondo prediseñado)

## Fase 4 — Gastos y balances

- [ ] Conversión a la moneda preferida con Frankfurter (tipos del BCE), guardando el tipo del día del gasto

## Fase 5 — Globo 3D

- [ ] Sustituir el hueco del globo por `globe.gl` con la textura NASA Blue Marble

## Fase 7 — Pulido

- [ ] Color de acento personal y modo claro

Detalle de todas las fases: `docs/PRODUCT.md`.
