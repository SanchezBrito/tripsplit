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

## 013 — Preferencias locales con Zustand + AsyncStorage

- **Elegido:** un store de Zustand (`src/features/settings/preferences-store.ts`) con `persist` sobre AsyncStorage.
- **Alternativas:** React Context + AsyncStorage a mano, guardarlas solo en Supabase.
- **Por qué:** son datos del dispositivo (no del servidor) que leen varias pantallas; `persist` los guarda y los recupera solo.
  Al leerlos se validan (`merge`): lo guardado en el móvil se trata como entrada no fiable.
  En la fase 2 se sincronizarán con el perfil para que te sigan al cambiar de móvil.

## 014 — Ajustes desde el avatar, no en un menú lateral

- **Elegido:** pantalla modal de Ajustes que se abre al tocar el avatar.
- **Alternativas:** menú lateral (drawer).
- **Por qué:** en iOS los menús laterales casi han desaparecido; las apps actuales abren los ajustes desde el perfil.
  Además ya teníamos el avatar como "tu cuenta" en la cabecera.

## 015 — Conversión de moneda con Frankfurter (planificado, fase 4)

- **Elegido:** API Frankfurter (tipos de referencia diarios del Banco Central Europeo).
- **Alternativas:** APIs comerciales con clave (Open Exchange Rates, Fixer).
- **Por qué:** gratis, sin clave (nada que proteger) y con datos oficiales. Limitación: solo ~30 monedas,
  por eso la lista de monedas preferidas (`src/lib/currencies.ts`) se limita a las que publica el BCE.

## 016 — Modo demo cuando no hay claves de Supabase

- **Elegido:** si `.env` no tiene URL y clave válidas (validadas con Zod), la app arranca con datos de ejemplo y sin login.
- **Alternativas:** fallar al arrancar, o pedir siempre las claves.
- **Por qué:** se puede probar y enseñar la interfaz sin backend (útil para el portfolio y para desarrollar el diseño),
  y nunca hay un "pantallazo" por configuración incompleta.

## 017 — Login con email y contraseña

- **Elegido:** `signInWithPassword` / `signUp`, con confirmación por email (opción por defecto de Supabase).
- **Alternativas:** magic link (requiere abrir un enlace que vuelva a la app: complicado en Expo Go),
  Google/Apple (requieren development build o configuración extra).
- **Por qué:** funciona igual en Expo Go y en web. Contraseña: mínimo 8 caracteres con letras y números, validada
  en el cliente (Zod) y en el servidor (`supabase/config.jsonc`).

## 018 — Web como SPA (`web.output: "single"`)

- **Por qué:** la plantilla venía con renderizado en servidor. La sesión se guarda en el almacenamiento del navegador,
  que no existe en el servidor; como SPA todo se ejecuta en el navegador y es más simple de desplegar.

## 019 — Permisos por columna en `profiles`

- **Elegido:** `grant update (display_name, avatar_url, preferred_language, preferred_currency)` en vez de `grant update`.
- **Por qué:** aunque la política RLS ya limita la fila, así ni siquiera tu propio usuario puede cambiar `id` o `created_at`.
  Defensa en profundidad: RLS decide **qué filas**, los grants deciden **qué columnas**.

## 020 — Repartos y "quién debe a quién" (lógica pura, fase 4)

- **Repartos** (`src/features/expenses/split.ts`): todo en enteros. Los céntimos sobrantes se reparten con el
  **método del resto mayor**, así la suma de las partes es siempre exactamente el total (10 € entre 3 = 3,34 + 3,33 + 3,33).
  Los porcentajes van en **puntos básicos** (33,33 % = 3333) para que sumen exactamente 10 000 sin decimales.
- **Mínimo de transferencias** (`settle-up.ts`): el método típico ("el que más debe paga al que más se le debe")
  usa como mucho n − 1 transferencias, pero **no siempre el mínimo**. El mínimo real = personas − (máximo número de
  subgrupos cuyos saldos suman 0). Encontrarlo es NP-difícil, pero con **programación dinámica sobre máscaras de bits**
  (2^n estados) es instantáneo para grupos de viaje (hasta 16 personas con saldo pendiente). Por encima, se usa el voraz.
- **Tests**: casos concretos, el ejemplo donde el voraz falla (4 vs 3 transferencias) y 200 casos aleatorios que
  comprueban que todo el mundo queda a 0.

## 021 — Globo 3D: globe.gl dentro de WebView (nativo) e iframe (web)

- **Elegido:** una página HTML mínima con `globe.gl` 2.46.2 + textura NASA Blue Marble, mostrada en
  `react-native-webview` (incluido en Expo Go) y, en web, en un `<iframe sandbox="allow-scripts">`.
  Archivos: `src/features/globe/` (`globe-html.ts` compartido, `globe.tsx` nativo, `globe.web.tsx` web).
- **Alternativas:** `expo-gl` + three.js nativo (más rendimiento, mucho más código), Mapbox (requiere development build).
- **Por qué:** el mismo código sirve en iPhone y en web, y funciona en Expo Go.
- **Comunicación:** la página avisa con `tripsplit-globe-ready`; la app le ordena volar con `flyTo(lat, lng)`
  (`injectJavaScript` en nativo, `postMessage` en web). Solo se envían números validados.
- **Coste:** necesita internet para cargar globe.gl y la textura (mientras tanto se ve la esfera de reserva).
  Mejora futura: empaquetar la textura en la app.
- **Tipos:** los tipos de `react-native-webview` 14 se rompen con React Native 0.88 (`props: never`), así que
  `globe.tsx` declara solo las props que usamos. Revisar al actualizar la librería.

## 022 — Permisos de viaje: el owner edita el viaje, todos editan el presupuesto

- **Elegido:** solo quien organiza (`owner`) cambia nombre, destino, fechas, moneda o portada, y solo esa persona
  borra el viaje. Cualquier miembro puede crear, editar y borrar bloques de presupuesto.
- **Por qué:** el presupuesto es cosa de todos; los datos base del viaje, no. Evita que alguien cambie la moneda o
  borre el viaje por accidente.
- Las comprobaciones viven en funciones `private.*` `SECURITY DEFINER` para evitar la recursión infinita de RLS
  (una política de `trip_members` que consulta `trip_members`).

## 023 — Invitaciones con código en vez de email o enlace

- **Elegido:** cada viaje tiene un `invite_code` de 10 caracteres generado por la BD; se comparte con el menú nativo
  (`Share`) y se canjea con la RPC `join_trip`.
- **Alternativas:** invitar por email (hay que enviar correos y el invitado debe tener cuenta), enlaces profundos
  (en Expo Go la URL `exp://` cambia según la red; con una build propia se podrá usar `tripsplit://join?code=`).
- **Por qué:** funciona hoy en Expo Go, por WhatsApp o donde sea, y es fácil de entender.

## 024 — Buscador de destinos con Open-Meteo

- **Elegido:** API de geocodificación de Open-Meteo: gratis, sin clave y con nombres en el idioma del usuario.
- **Alternativas:** Google Places / Mapbox (necesitan clave y facturación), lista fija de ciudades (se queda corta).
- **Coste:** uso no comercial. Si TripSplit se publicara, cambiar de proveedor (el código está aislado en `search.ts`).

## 025 — Portadas dibujadas en SVG

- **Elegido:** 5 portadas (`route`, `dusk`, `aurora`, `ember`, `stars`) dibujadas con `react-native-svg` y la
  paleta de la app. En la BD solo se guarda la clave, validada con un `check`.
- **Por qué:** pesan 0 KB, son coherentes con el diseño y funcionan sin conexión. Las fotos propias
  (Supabase Storage + `expo-image-picker`) quedan para el pulido.

## 026 — Tests de RLS en SQL contra el proyecto real

- **Elegido:** `supabase/tests/trips_rls.test.sql` crea usuarios falsos, actúa como cada uno
  (`set local role authenticated` + `request.jwt.claims`) y comprueba con `assert`. Todo va dentro de una
  transacción que acaba en `rollback`, así que no deja rastro.
- **Por qué:** sin Docker no hay base de datos local; así las políticas se prueban de verdad antes de cada cambio.

## 027 — Gastos multimoneda: se guarda el cambio del día

- **Elegido:** cada gasto guarda su importe en la moneda del ticket, el importe en la moneda del viaje y el tipo de
  cambio usado (del día del gasto, BCE vía Frankfurter). Saldos y presupuesto se calculan en la moneda del viaje.
- **Alternativa:** convertir siempre al cambio actual. Los saldos cambiarían solos cada día: confuso e injusto.
- **Al editar** un gasto sin cambiar la moneda se mantiene el cambio guardado.

## 028 — "Las partes suman el total" lo garantiza la base de datos

- **Elegido:** _constraint trigger_ `deferrable initially deferred` en `expenses` y `expense_shares`, más la RPC
  `save_expense` (`SECURITY INVOKER`) que escribe todo en una transacción.
- **Alternativa:** RPC `SECURITY DEFINER` sin permisos directos sobre las tablas. Funciona, pero salta la RLS y hay
  que repetir las comprobaciones a mano. Con _invoker_ + triggers, la regla se cumple venga de donde venga la escritura.
- **Peso (`weight`):** cada parte guarda lo que se escribió (1, puntos básicos o importe del ticket) para que el
  formulario se pueda reabrir tal cual.

## 029 — Conversión a la moneda preferida solo para mostrar

- **Elegido:** `<ConvertedAmount>` muestra "≈ 13,33 $" con el cambio de hoy junto al presupuesto y al gastado.
  No se guarda nada: es orientativo.
- **Por qué:** cada persona del grupo puede tener otra moneda preferida; los datos guardados son de todos.

## 030 — Escáner de tickets: la foto no se guarda

- **Elegido:** la app redimensiona la foto (1600 px, JPEG 70 %) y la envía en base64 a la Edge Function
  `scan-receipt`, que la pasa a Claude y la olvida. Solo queda una fila en `receipt_scans` para el límite diario.
- **Alternativa:** subirla a Supabase Storage y adjuntarla al gasto. Útil, pero guarda datos personales (tarjeta,
  dirección del local) y añade políticas de Storage. Se puede añadir más adelante.
- **Modelo:** `claude-opus-5-5` con esfuerzo `low` (leer un ticket es una tarea sencilla) y **structured outputs**
  (`output_config.format` con un JSON Schema): la respuesta siempre tiene la forma esperada. Además se valida con Zod.
  Los importes llegan como texto (`"12.50"`) y la app los convierte a enteros con `parseAmountInput`.
- **Fallbacks:** se activa `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`): si un filtro de
  seguridad rechaza la petición por error, la API la reintenta con un modelo adecuado en la misma llamada.

## 031 — Asignar líneas tocando avatares

- **Elegido:** cada línea empieza compartida por todos; tocar un avatar lo quita o lo pone. Cada línea se reparte a
  partes iguales entre sus personas y se suma por persona (`totalsByPerson`). Se guarda como un gasto "por importes".
- **Por qué:** es el caso real de una cena (la mayoría de cosas se comparten, alguna no) y reutiliza todo el sistema
  de gastos de la fase 4, incluida la conversión de moneda.

## 032 — Tema elegido al arrancar (modo claro y color de acento)

- **Elegido:** la preferencia se guarda en un almacenamiento **síncrono** (`expo-sqlite/kv-store` en el móvil,
  `localStorage` en web). `src/theme/colors.ts` la lee al cargar y construye la paleta; al cambiarla, la app se
  reinicia con `reloadAppAsync()`.
- **Alternativa:** un contexto de React con colores dinámicos en cada componente. Más fluido al cambiar, pero obliga a
  reescribir todos los `StyleSheet.create` (que se evalúan una sola vez). Cambiar de tema es raro: un reinicio es
  aceptable y el código sigue siendo simple.
- **`accentText`:** el ámbar sobre fondo claro no se lee bien como texto, así que cada acento tiene un tono oscuro
  para textos e iconos. Las portadas siguen siendo nocturnas en los dos modos (son "fotos").

## 033 — Globo: pausa, rutas y reducir movimiento

- El globo deja de dibujar cuando otra pantalla lo tapa (`useFocusEffect` → `pauseAnimation`): ahorra batería.
- Con "reducir movimiento" del sistema activado no gira solo, no vuela con animación y las rutas no se mueven.
- Tocar un destino abre el viaje; la página solo puede proponer ids que la app le envió.

## 034 — Foto emblemática del destino con Wikidata

- **Elegido:** el artículo de Wikipedia de la ciudad da su elemento de Wikidata; su imagen (P18) suele ser lo más
  icónico (Barcelona → Sagrada Família, París → torre Eiffel). Si no hay, la imagen principal del artículo en inglés.
  Nombres ambiguos ("Cuenca") se resuelven buscando por coordenadas, y se descarta cualquier lugar a más de 60 km.
- **Probado y descartado:** la imagen del artículo en castellano (para Barcelona era la bandera), consultas SPARQL a
  Wikidata (lentas, con timeouts) y la búsqueda geográfica por visitas (solo mira los 50 sitios más cercanos).
- **Seguridad:** solo se cargan imágenes de `upload.`/`thumb.wikimedia.org`; respuestas validadas con Zod.
- **Licencia:** fotos libres de Wikimedia Commons; se muestra autor y licencia en la cabecera del viaje.

## 035 — Chat del grupo con Supabase Realtime

- **Elegido:** tabla `trip_messages` con RLS (miembros leen y escriben como ellos mismos; cada uno borra solo lo suyo;
  no se editan), suscripción Realtime filtrada por viaje y envío optimista (el mensaje aparece al instante).
- **Por qué:** reutiliza la misma seguridad que el resto del viaje y no necesita otro servicio.

## 036 — Avisos de chat dentro de la app (no push, por ahora)

- **Elegido:** `ChatNotifier` escucha por Realtime los mensajes nuevos de mis viajes (la RLS filtra) y, si no estoy en
  ese chat, muestra un banner (`ChatToast`) que lleva al chat. Contadores de no leídos con una consulta de solo
  recuento (`head: true`) desde la última vez que abrí cada chat (guardado en el móvil).
- **Por qué no push:** las notificaciones con la app cerrada en iPhone necesitan una build propia (no Expo Go) y una
  cuenta de Apple Developer de pago. Cuando exista la build, se añade `expo-notifications` + una Edge Function que
  envíe el push al insertar un mensaje.

## 037 — Carrusel de viajes conectado al globo

- **Elegido:** los viajes en un carrusel horizontal con snap bajo el globo; la tarjeta que queda delante hace girar
  el globo a su destino (vuelo suave, deslizamiento a la misma altura entre viajes) y un toque la abre.
- **Alternativas:** lista vertical con doble toque (había que subir para ver el globo con muchos viajes) o globo solo
  decorativo (perdía su utilidad). El carrusel es el patrón mapa + tarjetas de Airbnb o Google Maps.

## 038 — Plantillas de apariencia con colores derivados

- **Elegido:** tres plantillas completas (`src/theme/theme-options.ts`). El usuario puede cambiar fondo, tarjetas,
  color principal, cabecera y los dos colores del globo; los colores de texto, cristal y "texto sobre acento" se
  **derivan** con la fórmula de contraste WCAG, así que una paleta personalizada nunca queda ilegible (tests).
- **Restablecer:** se guardan solo los colores cambiados (`overrides`); vaciarlos vuelve a la plantilla.
- Sigue aplicándose al arrancar (decisión 032): el editor tiene vista previa en directo y "Aplicar" reinicia la app.

## 039 — Globo con los países reales, dibujados

- **Elegido:** contornos de Natural Earth 1:110m (dominio público), simplificados a 118 KB y **empaquetados en la app**
  (`src/features/globe/countries.json`): sin descargas extra ni riesgo de que alguien cambie el archivo. globe.gl los
  pinta como polígonos planos con los colores del tema; el mar es un material mate del color de la plantilla.
- **Por qué:** el usuario quería la Tierra real pero con el estilo de la app; la foto de satélite chocaba con el diseño.

## 040 — Chat completo (reacciones, respuestas, edición, temas)

- **Base de datos:** `reply_to` (debe ser del mismo viaje, trigger), `edited_at` (lo pone la BD), `message_reactions`
  (una por persona y mensaje, lista cerrada de 8 emojis) y `trip_chat_settings` (tema compartido; quién y cuándo lo
  pone la BD). Todo con RLS y tests SQL (`chat_extras_rls.test.sql`).
- **Gestos (Gesture Handler 3, API de hooks):** doble toque = ❤️, mantener pulsado = menú de reacciones y acciones,
  deslizar a la derecha = responder. Los gestos son simultáneos con el scroll vertical (`failOffsetY`).
- **Sin upsert:** los permisos por columna no dejan a PostgREST hacer `insert … on conflict update` de todas las
  columnas, así que la app decide entre insertar, actualizar o borrar (sabe cuál es su reacción actual).

## 041 — Ventanas emergentes centradas y quietas

- **Elegido:** un único `CenteredSheet` (Modal con fundido, tarjeta en el centro) para invitar, acciones de mensaje,
  tema del chat, idioma y moneda. Sin deslizamientos ni rebotes: Alex dijo que el salto mareaba.

## 042 — Pagos entre personas como "gasto de liquidación"

- **Elegido:** `settle_debt` guarda el pago como un gasto con `kind = 'settlement'`: paga quien debía y toda la
  parte es de quien cobra. Así la lógica de saldos existente lo resta sin cambios. Las liquidaciones no cuentan como
  gasto del presupuesto y no pueden tener bloque (check). Deshacer = borrar ese gasto.
- **Alternativa:** una tabla de pagos aparte. Obligaba a duplicar la lógica de saldos en la app y en la BD.

## 043 — Nuevo código de invitación con una función privilegiada

- **Elegido:** `regenerate_invite_code` (`SECURITY DEFINER`) porque nadie tiene permiso para escribir
  `invite_code` (así nadie elige un código fácil de adivinar). Comprueba que quien llama es el organizador y
  siempre genera un código aleatorio. El aviso del revisor de Supabase sobre ella es intencionado.

## 044 — Historial tipo "Wrapped"

- **Elegido:** `trips.completed_at` (solo el organizador; reabrir = null). La Home muestra solo viajes activos; el
  historial es una pantalla de diapositivas a pantalla completa (scroll con "paging") con una intro, una por viaje y un
  resumen. Las cifras salen de una función pura (`features/history/recap.ts`) con tests.
- Los totales no se suman entre monedas distintas: se muestra un total por moneda.

## 045 — Gráficos sin librería

- **Elegido:** barras dibujadas con `View` (un solo color, el acento), no una librería de gráficos: solo hay dos
  gráficos sencillos y así no añadimos peso ni dependencias nativas. Tocar una barra muestra el importe de ese día.

## 046 — Recuperar contraseña con código, no con enlace

- **Elegido:** `resetPasswordForEmail` + `verifyOtp({ type: 'recovery' })`. Un enlace necesitaría deep links (que en
  Expo Go no funcionan bien); un código se escribe en la propia app. Requiere `{{ .Token }}` en la plantilla de email.

## 047 — Borrar cuenta sin romper los viajes de los demás

- **Elegido:** `delete_my_account()` pasa los viajes que organizo a quien se unió primero, borra los viajes donde estoy
  solo, me saca de todos, deja mis gastos (para que los saldos del grupo no cambien), anonimiza mi perfil y borra mi
  login. Para que el perfil anónimo sobreviva, `profiles` ya no se borra en cascada desde `auth.users`.

## 048 — Portadas propias en Storage privado

- **Elegido:** bucket privado `trip-covers` con carpetas por viaje y URLs firmadas de 1 h. Solo el organizador sube o
  borra; los miembros ven. La foto se reduce a un JPEG de ~200 KB en el móvil antes de subirla.

## 049 — Pasar el viaje a otro organizador

- **Elegido:** `transfer_trip_ownership` (privilegiada, como `regenerate_invite_code`): nadie puede escribir `role`
  directamente para que ningún miembro se ascienda solo.

## 050 — Compartir el resumen como imagen

- **Elegido:** `react-native-view-shot` hace una captura de una tarjeta 9:16 (exportada a 1080×1920) y
  `expo-sharing` abre el menú de compartir del móvil. Las dos vienen en Expo Go.
- Primero se enseña una vista previa: el usuario ve exactamente la imagen que va a mandar.
- **Web:** comparte el texto (o lo copia si el navegador no tiene menú de compartir). Capturar en web pediría
  `html2canvas-pro`; `share-image.web.ts` evita que esa dependencia entre en el bundle.
- Los mensajes usan el formato de WhatsApp (`*negrita*`). La invitación deja el código como última palabra
  de 10 caracteres, que es la que lee `extractInviteCode` al pegar el mensaje.

## 051 — El globo se mueve solo

- **Elegido:** sin arrastre (`enableRotate = false` y `touch-action: pan-y`): cualquier deslizamiento sobre el
  globo baja la pantalla. Con viajes, el globo los visita uno tras otro (vuelo + 3,5 s de parada); sin viajes,
  gira despacio. Al elegir una tarjeta del carrusel va a ese destino y retoma el recorrido a los 10 s.
- Alternativa descartada: arrastrar solo en horizontal; seguía "comiendo" gestos y no aportaba nada.

## 052 — Destinos que no son ciudades

- **Elegido:** dos búsquedas a la vez: Open-Meteo (pueblos y ciudades) y Wikipedia en el idioma del usuario
  (lugares con coordenadas de tipo monumento, montaña, isla, lago…), con el país sacado de Wikidata (P17 → P297).
  Si una de las dos falla, se muestran los resultados de la otra.
- Descartados: Photon (OSM) no tiene castellano ni catalán y no encontraba parques nacionales; la consulta SPARQL
  de Wikidata tardaba entre 0,3 y 5,5 s.
- La foto ya funcionaba para estos lugares (Wikidata P18); se añadió una búsqueda de texto como último intento para
  nombres que no son título de artículo. La comprobación de distancia (60 km) evita fotos de otro sitio.

## 053 — Personas sin cuenta (invitados)

- **Elegido:** un invitado es un `profile` sin login con `guest_trip_id` (el único viaje al que pertenece). Como gastos,
  repartos y saldos apuntan a `profiles`, los invitados pagan y deben sin tocar nada más. Si se borra el viaje, se
  borran sus invitados.
- Cualquier miembro añade o renombra invitados; el organizador los quita (regla de siempre).
- Al unirse con código, si el viaje tiene invitados se pregunta "¿Eres alguno de ellos?". `claim_guest` pasa sus
  gastos y repartos a tu cuenta (sumando si los dos estabais en el mismo gasto) y borra los pagos que quedarían de ti
  a ti. Los saldos no cambian.
- Un invitado nunca puede ser organizador (no puede entrar). Al borrar tu cuenta, tus viajes pasan a alguien con cuenta.
- Alternativa descartada: una tabla aparte de invitados; obligaba a duplicar toda la lógica de gastos.

## 054 — Funcionar sin conexión

- **Elegido:** TanStack Query guarda en el móvil (AsyncStorage, 7 días) lo que ya se cargó, así que la app abre sin
  conexión con los últimos viajes, gastos y saldos. NetInfo avisa de si hay conexión (en la web, el propio navegador).
- Un gasto apuntado sin conexión aparece al momento ("Pendiente de subir") y se envía solo al volver, incluso si se
  cerró la app: su función está registrada en el cliente (`setMutationDefaults`) y la mutación pausada se guarda.
- Sin duplicados: el móvil elige el id del gasto y `save_expense` inserta o, si ya existe, reescribe.
- Al cambiar de usuario (o cerrar sesión) se borra todo lo guardado: en un móvil compartido nadie ve datos de otro.
- Limitaciones: un gasto en otra moneda necesita un cambio ya cargado antes; borrar o marcar pagado sigue pidiendo conexión.

## 055 — Exportar los gastos

- **Elegido:** dos formatos. CSV (una fila por gasto y una columna por persona; `;` y coma decimal en es/ca/fr, como
  espera Excel; con BOM para los acentos) y un resumen en PDF (`expo-print` convierte un HTML en PDF en el móvil).
  Se comparten con el menú del sistema. En la web: el CSV se descarga y el resumen abre la ventana de imprimir.
- Seguridad: las celdas que empiezan como una fórmula (=, +, -, @) llevan un apóstrofo (evita "CSV injection"), y todo
  el texto del HTML se escapa.

## 056 — Pagar con PayPal (y por qué no Bizum)

- **Elegido:** cada persona puede guardar su usuario de PayPal.me (`profiles.paypal_username`). En "Para quedar en paz",
  si debo dinero a alguien que lo tiene, aparece "Pagar X con PayPal": abre `paypal.me/<usuario>/<importe><moneda>`
  con el importe ya puesto. Después se marca como pagado, igual que antes (la app no ve si el pago se hizo).
- Solo se guarda el usuario: nunca emails, teléfonos ni cuentas bancarias. Restricción en BD (`^[A-Za-z0-9]{1,20}$`),
  Zod en el formulario (acepta pegar el enlace) y otra vez al leerlo, así nunca se forma un enlace a otra web.
- **Bizum descartado:** no tiene enlaces públicos para pedir o enviar dinero desde otra app; solo funciona dentro de
  la app de cada banco.

## 057 — Plan del viaje (itinerario sencillo)

- **Elegido:** una tabla `itinerary_items` (día, hora opcional, qué, nota). Lista agrupada por días en la pantalla del
  viaje; cualquier miembro añade y edita, como el presupuesto. Se sincroniza en tiempo real.
- Sin mapa, adjuntos ni reservas enlazadas: mantenerlo simple. Si cambian las fechas del viaje, los planes que quedan
  fuera se muestran aparte ("Fuera de las fechas") para moverlos o borrarlos, no se pierden.
- Límite de 300 planes por viaje (trigger) para que nadie pueda llenar la base de datos.

## 058 — Avisos de presupuesto

- **Elegido:** avisos dentro de la app, sin notificaciones push (piden cuenta de Apple de pago). Dos sitios:
  un recuadro en la pantalla del viaje con los presupuestos (total o bloques) al 80 % o pasados, y un mensaje con
  vibración de aviso justo al guardar el gasto que cruza el límite (solo la primera vez para cada nivel).
- El cálculo es puro (`budget-alerts/alerts.ts`, con tests): al editar un gasto cuenta la diferencia, y si cambia
  de bloque, lo resta del viejo y lo suma al nuevo. Los pagos entre personas no cuentan como gasto.

## 059 — Bienvenida (onboarding)

- **Elegido:** 3 pantallas solo la primera vez, antes de iniciar sesión: planear, apuntar gastos y quedar en paz (el
  orden de un viaje). "Saltar" siempre visible. Se guarda en el móvil (kv-store / localStorage, lectura síncrona como el
  tema) y la ruta `welcome` va con `Stack.Protected`, así que al acabar se abre el inicio de sesión sin parpadeos.

## 060 — Privacidad y condiciones (BORRADOR)

- **Elegido:** dos textos en lenguaje claro dentro de la app (ruta `/legal?doc=privacy|terms`), en los 4 idiomas,
  accesibles con y sin sesión: enlaces en el inicio de sesión (con aviso al crear cuenta) y en Ajustes.
- Basados en lo que la app hace de verdad: qué se guarda, proveedores (Supabase, Anthropic, Expo, Open-Meteo,
  Wikipedia/Wikidata, Frankfurter, PayPal), sin publicidad ni analítica, borrado de cuenta, edad mínima 14 (España).
- **Pendiente de Alex:** es un borrador, no asesoría legal. Rellenar `LEGAL_CONTACT` en `src/features/legal/legal.ts`
  y que lo revise alguien antes de publicar en las tiendas. Al cambiar los textos, actualizar `LEGAL_UPDATED`.

## 061 — Pasaporte de viajero (sellos, logros, ranking y ceremonia)

- **% del mundo:** países distintos de viajes finalizados entre 195 (ONU + Vaticano + Palestina). Los territorios
  (Groenlandia, Puerto Rico…) dan sello y se pintan, pero no suben el %. La misma lista está en la app
  (`world-countries.ts`) y en la base de datos (`private.world_countries`), para que el ranking y el % coincidan.
- **Cuenta al finalizar el viaje.** Niveles y logros se calculan en el móvil (`passport.ts`, puro y con tests).
- **Ceremonia:** al pulsar "Finalizar viaje" se abre `/passport?stamp=<id>`: la bola 3D gira como una ruleta
  (`spinTo` en la página del globo), se para en el país y lo pinta en tinta de sello, cae el sello con rebote y
  vibración, y salen país nuevo, subida de nivel y logros. Con "reducir movimiento", solo fundidos. Si la bola no
  carga, el sello sale igual a los 7 s.
- **Resto del grupo:** el móvil guarda qué viajes ya "selló" cada persona (kv-store / localStorage). La primera vez
  marca todo lo antiguo en silencio; los nuevos ponen "¡Sello nuevo!" con pulso en la tarjeta de inicio.
- **Ranking** con quien has compartido viaje, en el servidor (`passport_leaderboard()`, security definer) para que
  sea igual para todos y no se pueda trucar. Solo totales (países, viajes), nunca cuáles. Cada uno puede ocultarse
  (`profiles.passport_public`, activado por defecto, interruptor en Ajustes > Cuenta).
- **Compartir:** imagen 9:16 (mapa, %, nivel, últimos logros) reutilizando `SharePreview`, que ahora acepta
  cualquier tarjeta; en la web, el texto.
- Límite conocido: un viaje = un país (el del destino principal).

## 062 — Ronda de diseño: pestañas, botón flotante y animaciones

- **Pantalla del viaje con pestañas** (Resumen · Gastos · Cuentas · Plan · Grupo) en lugar de una lista de ~10
  bloques. La pestaña va en la URL (`?tab=`), así que "volver" y los enlaces la respetan. Cambiar de pestaña no se
  anima (se hace muchas veces: tiene que ser instantáneo); solo la píldora se desliza.
- La foto se encoge al hacer scroll y la fila de pestañas se queda pegada arriba. Todo con un `useAnimatedScrollHandler`
  en el hilo de la interfaz: el scroll nunca provoca renders de React.
- **Botón flotante "+ Gasto"** en todas las pestañas menos Grupo; se pliega al bajar y vuelve al subir. Mantener
  pulsado ofrece "Escanear ticket" (también como acción de accesibilidad).
- **Resumen**: gastado vs. presupuesto, lo que debes o te deben (con botón de PayPal), lo de hoy en el plan, los
  últimos gastos y el chat. Lógica pura en `trips/trip-status.ts` (con tests), reutilizada por el inicio.
- **Animaciones**: cifras que cuentan al cambiar (`AnimatedNumber`, no en la primera aparición), barras de
  presupuesto que se llenan y pasan a rojo, filas de gastos que entran, salen y se recolocan, y deslizar un gasto para
  editarlo o borrarlo (`ReanimatedSwipeable`, con las mismas acciones para lectores de pantalla). Con "reducir
  movimiento" todo cambia sin animación.
- **Añadir gasto**: importe enorme primero, moneda como chip, categorías como iconos, "Pagó" y "Para quién" con
  avatares, reparto avanzado escondido tras "Ajustar reparto", fecha Hoy/Ayer/Otro día y "Guardar" fijo encima del
  teclado. La validación y el guardado sin conexión no cambian.
- **Inicio**: el viaje en curso (o el próximo) destacado con día del viaje, gasto de hoy, tu saldo y accesos rápidos.
- En la web deslizar con el ratón funciona peor: allí se edita/borra tocando el gasto, como antes.

## 063 — Tutorial: guía con burbujas y viaje de ejemplo

- **Guía con burbujas** la primera vez que se abre un viaje en el móvil (pestaña Resumen): pestañas, "+ Gasto",
  tus cuentas e invitar. La pantalla se oscurece salvo el elemento señalado (4 paneles alrededor, medido con
  `measureInWindow`, dentro de un `Modal` para que vaya encima de todo y funcione igual en la web). Si un elemento no
  está en pantalla, ese paso se salta. Se guarda "visto" en el móvil (`createSeenStore` ahora acepta la clave y se
  puede reiniciar) y se puede volver a ver con el botón "?" junto al nombre del viaje (antes estaba en Ajustes, donde nadie lo encontraría).
- **Viaje de ejemplo** ("Lisboa (ejemplo)") desde el inicio vacío: se crea con las mismas llamadas que un viaje real
  (mismas validaciones y RLS, sin cambios en la base de datos): 3 invitados sin cuenta (Ana, Ben, Carla), 3 bloques
  que suman 600 €, 4 gastos y 2 planes. Datos en una función pura con tests; se borra como cualquier viaje.

## 064 — Inicio sin el viaje destacado

A Alex no le gustaba el aviso del viaje ("Faltan 4 días") bajo la bola del mundo: se quita y el inicio deja solo el
pasaporte y la lista de viajes. El estado del viaje sigue en su propia pantalla (chip de fase y pestaña Resumen).

## 065 — Pestañas del viaje como cabecera fija nativa

- Las pestañas flotaban encima y se movían con un `translateY` calculado en cada scroll: en la web (y en Expo Go)
  iban un fotograma tarde y "temblaban". Ahora son `stickyHeaderIndices` del propio ScrollView: el scroll las mueve
  directamente. Un relleno transparente del alto de la barra compacta (con margen negativo) hace que, al quedarse
  fijas, queden justo debajo de ella.
- La fila de pestañas solo se desplaza de lado si la pestaña activa queda cortada; la primera etiqueta se alinea con
  el borde del contenido y la píldora toma la altura y posición medidas de la pestaña.
- En "Añadir gasto", el importe se alinea a la izquierda como el resto de campos y la píldora de moneda va al borde
  derecho, en vez de quedar centrados.
