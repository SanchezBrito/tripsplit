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

## Fase 2 — Auth + Home ✅

- [x] Cliente de Supabase + validación de `.env` con Zod + **modo demo** sin claves
- [x] Migración `profiles` con RLS, permisos por columna y trigger de alta
- [x] Pantalla de entrar / crear cuenta (Zod, errores traducidos, 4 idiomas)
- [x] Rediseño del login: Tierra 3D de héroe, selector deslizante, campos con icono, ver contraseña
- [x] Rutas protegidas (`Stack.Protected`), cerrar sesión en Ajustes
- [x] Home con estado vacío para usuarios reales y datos de ejemplo en modo demo
- [x] Preferencias sincronizadas con el perfil
- [x] Proyecto de Supabase creado, `.env` relleno y migración aplicada (`npx supabase db push --remote`; la CLI 3.x apunta a local por defecto)
- [x] Registro + confirmación por email + login probados en el iPhone
- [x] `supabase db advisors --remote` y revisión de seguridad cerrada (ver `docs/SECURITY.md`)

## Fase 3 — Viajes y bloques ✅ (falta probarla en el iPhone)

- [x] Tablas `trips`, `trip_members` y `budget_blocks` con RLS, permisos por columna y Realtime
- [x] Tests de RLS en SQL (`npm run db:test`) pasando contra el proyecto real
- [x] Crear viaje: buscador de destino, nombre automático, calendario de fechas, moneda local sugerida, portada
- [x] Detalle del viaje: portada, presupuesto total, bloques por categoría, personas, invitar con código
- [x] Editar / borrar viaje (owner), salir del viaje (member), unirse con código
- [x] Bloques de presupuesto: crear, editar y borrar (todos los miembros)
- [x] Tiempo real: los cambios de otros aparecen solos
- [x] Home con viajes reales, esqueletos de carga y estado de error; el globo gira al destino que abres
- [x] Revisión de seguridad + advisors (ver `docs/SECURITY.md`)
- [ ] **Siguiente (Alex):** probar en el iPhone con otra cuenta (crear viaje, invitar, unirse, editar bloques a la vez)
- [ ] Más adelante: foto propia de portada (Storage), regenerar el código de invitación, quitar miembros desde la app

## Fase 4 — Gastos y balances ✅ (falta probarla en el iPhone)

- [x] Lógica de repartos (iguales, porcentajes, importes) y mínimo de transferencias, con tests
- [x] Tablas `expenses` y `expense_shares` con RLS, triggers de integridad y RPC `save_expense`; tests SQL
- [x] Formulario de gasto: importe, moneda del ticket, concepto, quién pagó, reparto, bloque y fecha
- [x] Gastos en otra moneda convertidos al cambio del día (Frankfurter / BCE), guardando el cambio
- [x] Saldos por persona, "para quedar en paz" con el mínimo de transferencias y lista de gastos
- [x] Gastado por bloque con barra de progreso; "≈" en la moneda preferida en tarjetas y presupuesto

## Fase 5 — Globo 3D ✅ (falta probarlo en el iPhone)

- [x] Globo `globe.gl` con textura NASA, atmósfera, destinos con anillos ámbar, giro automático y con el dedo
- [x] Al tocar una tarjeta de viaje, el globo vuela hasta el destino
- [ ] **Probar en el iPhone** (rendimiento de WebGL en Expo Go)
- [x] Buscador de destino al crear viaje (fase 3); el globo gira al viaje que abres
- [x] Tocar un destino del globo abre el viaje; rutas animadas que unen los viajes por fecha
- [x] El globo se pausa cuando otra pantalla lo tapa y respeta "reducir movimiento" del sistema

## Fase 6 — Ticket con IA ✅ (falta poner la clave de la IA y probarlo)

- [x] Edge Function `scan-receipt`: sesión obligatoria, pertenencia al viaje por RLS, 30 tickets/día por persona
- [x] Claude con structured outputs + validación con Zod; la foto no se guarda nunca
- [x] Pantalla: hacer foto o elegirla, la IA lee las líneas, tocas los avatares de quién tomó qué, se guarda como gasto
- [ ] **Siguiente (Alex):** crear la clave de la IA y subirla a los secrets (ver el informe final / README)

## Fase 7 — Pulido ✅

- [x] Color de acento personal (5 colores) y modo claro "Vuelo de día" / oscuro / como el móvil
- [x] README de portfolio
- [x] Revisión de seguridad final (ver `docs/SECURITY.md`)

## Ronda de mejoras (2026-12-02)

- [x] Web publicada en EAS Hosting para probar desde cualquier móvil: https://brito-06-tripsplit.expo.app (`npm run deploy:web`)
- [x] Pantalla de error amigable en vez de pantalla en blanco
- [x] Mantener pulsada una tarjeta: borrar (organizador) o salir del viaje (miembro)
- [x] Pegar el mensaje de invitación entero para unirse
- [x] Copiar el código de invitación al portapapeles
- [x] Con varios viajes: el primer toque gira el globo, el segundo abre el viaje
- [x] Foto emblemática del destino (Wikimedia) en las tarjetas y en la cabecera del viaje
- [x] Chat rápido del grupo dentro de cada viaje (tiempo real, respuestas rápidas)
- [x] Código de invitación en un pop-up pequeño, abierto con un icono junto al nombre del viaje
- [x] El globo vuela como un avión y hace zoom cerca del destino elegido
- [x] Avisos de chat dentro de la app (banner arriba + contadores de no leídos)
- [x] Carrusel de viajes bajo el globo: deslizar gira el globo, un toque abre el viaje
- [x] Fotos también para países enteros (capital, sin mapas ni satélite)
- [x] Web: altura real de la pantalla y sin rebote; sin rebote en Home y viaje
- [x] Tres plantillas (A Día, B Costa, C Noche) + editor de colores con vista previa y "Restablecer"
- [x] Globo "real ilustrado": países reales (Natural Earth, incluidos en la app) pintados con los colores del tema
- [x] Chat tipo Instagram: reacciones (doble toque ❤️ / mantener pulsado), responder deslizando, editar, deshacer envío y 8 temas compartidos por viaje
- [x] Ventanas emergentes centradas y sin saltos (fundido suave)
- [x] Chat: barra pequeña con los avatares, sin sugerencias; los temas solo colorean mis burbujas
- [x] Idioma y moneda en la Home (bandera y símbolo junto a "Unirme"); Ajustes = Apariencia + Cuenta
- [x] Revisión general de seguridad (2026-12-03) y arreglo del enlace de crédito de las fotos
- [x] Marcar deudas como pagadas (y deshacer): los saldos se actualizan para todos
- [x] Cambiar tu nombre y tu contraseña desde Ajustes
- [x] El organizador puede quitar miembros y generar un código de invitación nuevo
- [x] Gráficos de gasto por categoría y por día; búsqueda y filtro "quién pagó" en la lista de gastos
- [x] Foto propia de portada (Supabase Storage privado, solo el organizador)
- [x] Viaje completado + historial tipo "Wrapped" (dónde, cuándo, con quién, cuánto; resumen final para compartir)
- [x] Compartir el resumen como imagen tipo story (9:16) y mensajes con formato de WhatsApp
- [x] Home: el viaje recién creado sale el primero y su tarjeta parpadea; el globo no se arrastra, recorre solo los destinos
- [x] Destinos que no son ciudades (parques temáticos, parques nacionales, monumentos, islas…) con su foto emblemática
- [x] ¿Olvidaste la contraseña? con código por email (falta que Alex añada {{ .Token }} a la plantilla de Supabase)
- [x] Borrar la cuenta sin romper los viajes compartidos
- [x] Pasar el rol de organizador a otro miembro
- [x] Personas sin cuenta en el viaje (invitados) y "¿Eres alguno de ellos?" al unirte
- [x] Funciona sin conexión: datos guardados en el móvil y gastos que se suben solos al volver
- [x] Exportar los gastos: resumen en PDF y hoja de cálculo (CSV)
- [x] Pagar con PayPal con el importe ya puesto (usuario de PayPal.me en Ajustes)
- [x] Plan del viaje por días (itinerario sencillo, compartido y en tiempo real)
- [x] Avisos de presupuesto (al 80 % y al pasarse), en la pantalla del viaje y al guardar un gasto
- [x] Pantallas de bienvenida la primera vez
- [x] Política de privacidad y condiciones de uso (borrador; falta el email de contacto)
- [x] Repaso de accesibilidad: barras de progreso con nombre y valor, títulos de sección como encabezados, pasos de la bienvenida
- [x] Pasaporte de viajero: % del mundo, mapa con sellos, niveles, logros, ceremonia con ruleta al finalizar un viaje, ranking con compañeros y compartir
- [x] Tutorial: guía con burbujas en el viaje (y "?" junto al nombre del viaje para verla otra vez) y viaje de ejemplo para probar
- [x] Anuncio animado de 30 s (marketing/ad.html), para grabar como vídeo
- [ ] Notificaciones push con la app cerrada (necesita build propia + cuenta de Apple Developer)
- [x] Ronda de diseño: viaje con pestañas y foto que se encoge, botón flotante "+ Gasto", cifras y barras animadas, deslizar para editar/borrar, añadir gasto más rápido, viaje en curso destacado en el inicio
- [x] Arreglo: los botones de cerrar (X) funcionan después de recargar la web o de cambiar el tema
- [x] Depuración 1 (web): pestañas fijas en la web, formulario de gasto que se salía, recuadro negro en los campos, viaje inexistente cargando sin fin, "Diciembre De", frases con "tú" ("Lucía te paga", "Pagaste tú", "te deben"), rutas del globo que se salían
- [ ] Depuración 2: pruebas en el iPhone (`docs/PRUEBAS-IPHONE.md`)
- [x] Ajustes con menú: botón de menú en el inicio, tarjeta de perfil, apartados (Apariencia, Idioma, Moneda, Privacidad, Condiciones), Cuenta y Apariencia en su propia pantalla
- [ ] Claridad de uso y rediseño

## Ideas para después

- [ ] Build propia con EAS para enlaces de invitación `tripsplit://join?code=`

Detalle de todas las fases: `docs/PRODUCT.md`.
