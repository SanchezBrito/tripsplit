# Seguridad

Reglas del proyecto en `CLAUDE.md` (sección "Seguridad"). Aquí, el resultado de cada revisión por fase.

## Revisión — Fase 1 (2026-12-01)

Alcance: todo el repositorio (código, configuración, dependencias e historial de git).

| #   | Comprobación                                                       | Resultado    |
| --- | ------------------------------------------------------------------ | ------------ |
| 1   | Ningún `.env` ni archivo de claves en git (ni en el historial)     | ✅           |
| 2   | `.env`, `.env.local`, `.env.production`, `supabase/.env` ignorados | ✅           |
| 3   | `.env.example` sin valores reales                                  | ✅           |
| 4   | Ninguna clave con patrón de secreto en el código                   | ✅           |
| 5   | `EXPO_PUBLIC_*` solo para URL y clave pública de Supabase          | ✅           |
| 6   | Datos guardados en el móvil (preferencias) validados al leerlos    | ✅           |
| 7   | Sin llamadas de red todavía (nada que exponer)                     | ✅           |
| 8   | Dependencias: `npm audit --omit=dev`                               | ⚠️ ver abajo |

### Hallazgos

1. **`minimatch` (moderada, ReDoS)** dentro de `@expo/fingerprint`, una herramienta de build de Expo.
   - Riesgo real: muy bajo. No va dentro de la app; solo se ejecuta en tu PC con patrones que controlamos nosotros.
   - `npm audit fix --force` propone bajar Expo a la versión 52, que rompería el proyecto. **Decisión: aceptar**
     y revisar cuando Expo publique un parche (`npx expo install --fix`).
2. **Las reglas `deny` de Claude solo bloquean la herramienta `Read`**: un comando de terminal (`cat .env`) podría
   leer el archivo. Mitigación: la regla está escrita en `CLAUDE.md` y Claude no debe leer `.env` por ningún medio.
3. **Para la fase 2**: la sesión de Supabase se guardará en el almacenamiento del móvil. Es lo estándar en apps
   Expo; los tokens caducan y se renuevan. Se valorará `expo-secure-store` si se guardan datos más sensibles.

## Políticas RLS por tabla

### `profiles` (migración `20261201193652_create_profiles.sql`)

| Acción            | Quién               | Regla                                                                                                                                        |
| ----------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Leer (`select`)   | Usuarios con sesión | Su propio perfil **y el de quien comparte viaje contigo** (`private.shares_trip_with(id)`)                                                   |
| Editar (`update`) | Usuarios con sesión | Solo su propio perfil (`USING` + `WITH CHECK`), y solo las columnas `display_name`, `avatar_url`, `preferred_language`, `preferred_currency` |
| Crear (`insert`)  | Nadie desde la app  | Lo crea el trigger `on_auth_user_created` al registrarse                                                                                     |
| Borrar (`delete`) | Nadie desde la app  | Se borra en cascada al eliminar el usuario de Auth                                                                                           |
| Anónimos          | Sin acceso          | `revoke all ... from anon`                                                                                                                   |

- La función del trigger usa `SECURITY DEFINER` (necesario: Auth no tiene permisos sobre `public`), pero con
  `search_path = ''`, solo inserta la fila del usuario recién creado y nadie puede ejecutarla directamente.
- `raw_user_meta_data` (editable por el usuario) solo se usa como nombre inicial, recortado a 50 caracteres,
  **nunca** para decidir permisos.
- Desde la fase 3, tus compañeros de viaje ven tu nombre y también tu idioma y moneda preferidos (no es información sensible).

### Funciones auxiliares (esquema `private`, migración `20261201213507_create_trips.sql`)

`private.is_trip_member(trip)`, `private.is_trip_owner(trip)` y `private.shares_trip_with(user)` responden **solo
sobre el usuario actual** y devuelven un booleano. Son `SECURITY DEFINER` para que la política de `trip_members`
pueda mirar `trip_members` sin llamarse a sí misma en bucle (recursión infinita). Viven en un esquema que la API no
expone, así que no se pueden llamar por HTTP.

### `trips`

| Acción   | Quién               | Regla                                                                                |
| -------- | ------------------- | ------------------------------------------------------------------------------------ |
| Leer     | Miembros del viaje  | `is_trip_member(id)` (o quien lo creó, para que `insert … returning` funcione)       |
| Crear    | Usuarios con sesión | Solo a tu nombre: `created_by = auth.uid()`. Un trigger te añade como `owner`        |
| Editar   | Solo quien organiza | `is_trip_owner(id)` en `USING` y `WITH CHECK`; solo las columnas de datos del viaje  |
| Borrar   | Solo quien organiza | `is_trip_owner(id)`. Miembros y bloques se borran en cascada                         |
| Columnas | Nadie desde la app  | `invite_code`, `created_by`, `id` y fechas de control no tienen permiso de escritura |

### `trip_members`

| Acción | Quién                     | Regla                                                                                  |
| ------ | ------------------------- | -------------------------------------------------------------------------------------- |
| Leer   | Miembros del viaje        | Ves a las personas de tus viajes                                                       |
| Crear  | Nadie directamente        | Solo el trigger (owner) y `join_trip(code)` (member)                                   |
| Editar | Nadie                     | Sin permiso de `update`: nadie puede ascenderse a `owner`                              |
| Borrar | Tú mismo o quien organiza | Solo filas `member`: puedes salir o te pueden quitar; el `owner` borra el viaje entero |

### `budget_blocks`

| Acción                         | Quién              | Regla                                                                             |
| ------------------------------ | ------------------ | --------------------------------------------------------------------------------- |
| Leer / crear / editar / borrar | Miembros del viaje | `is_trip_member(trip_id)`; `trip_id` no se puede cambiar (sin permiso de columna) |

### `join_trip(code)` (RPC)

`SECURITY DEFINER` porque antes de unirte la RLS te oculta el viaje. Solo añade **al propio usuario** como
`member`, solo devuelve el id del viaje y `anon` no puede llamarla. El código tiene 10 caracteres hexadecimales
(unos 1,1 billones de combinaciones).

### Tests

`supabase/tests/trips_rls.test.sql` (`npm run db:test`) crea 3 usuarios falsos dentro de una transacción que se
deshace al final y comprueba más de 30 reglas: un extraño no ve nada, un miembro no puede editar el viaje ni
ascenderse, nadie mueve un bloque a otro viaje, al salir pierdes el acceso, `anon` no puede ni preguntar… Todas pasan.

### `expenses` y `expense_shares` (migración `20261201223714_create_expenses.sql`)

| Acción                         | Quién              | Regla                                                                             |
| ------------------------------ | ------------------ | --------------------------------------------------------------------------------- |
| Leer / crear / editar / borrar | Miembros del viaje | `is_trip_member(trip_id)`; las partes, con `can_access_expense(expense_id)`       |
| Crear                          | Miembros           | `created_by = auth.uid()` (se rellena solo; no hay permiso para escribirlo)       |
| Columnas                       | Nadie              | `trip_id` de un gasto no se puede cambiar; las partes no se editan, se reemplazan |

**Integridad (triggers, protegen cualquier camino, no solo la app):**

- Quien paga y cada persona con una parte **tienen que ser miembros del viaje**.
- El bloque elegido tiene que ser **del mismo viaje**.
- **Las partes suman exactamente el total** del gasto. Es un _constraint trigger_ diferido: se comprueba al
  hacer COMMIT, así el gasto y sus partes se pueden escribir en varias sentencias dentro de una transacción.
- `save_expense` es `SECURITY INVOKER`: escribe gasto + partes en una sola transacción con los permisos de
  quien llama, así que la RLS y los triggers se aplican igual que en una llamada directa.

**Limitaciones conocidas:** el tipo de cambio lo calcula la app (Frankfurter); un miembro malicioso podría guardar
un cambio falso. Entre amigos es aceptable; se ve en el gasto (importe original y convertido). Borrar una cuenta
con gastos fallaría por la regla de las partes (no existe esa función todavía).

## Revisión — Fase 2 (2026-12-01, cerrada)

| Comprobación                                                                                       | Resultado                     |
| -------------------------------------------------------------------------------------------------- | ----------------------------- |
| Solo URL + clave publishable en `EXPO_PUBLIC_*`, validadas con Zod                                 | ✅                            |
| RLS activado en `profiles` y sin acceso anónimo                                                    | ✅                            |
| `UPDATE` con `USING` + `WITH CHECK` y permisos por columna                                         | ✅                            |
| Funciones `SECURITY DEFINER` con `search_path` vacío y `EXECUTE` revocado                          | ✅                            |
| Errores de Auth traducidos a mensajes propios (no se muestra texto del servidor)                   | ✅                            |
| Contraseñas: 8+ caracteres con letras y números (cliente y servidor)                               | ✅                            |
| En la BD real: RLS activo, 2 políticas, `anon` sin `SELECT`, `authenticated` sin `INSERT`/`DELETE` | ✅ (consulta de solo lectura) |
| Registro, confirmación por email, login y guardado de preferencias probados en el iPhone           | ✅                            |
| `supabase db advisors --remote`: sin errores; 1 aviso (ver abajo)                                  | ✅                            |

**Aviso aceptado:** _Leaked Password Protection Disabled_ (comprobar contraseñas filtradas contra HaveIBeenPwned). Es una función de los planes de pago de Supabase. Mitigación actual: mínimo 8 caracteres con letras y números en cliente y servidor. Activarla si el proyecto pasa a un plan de pago.

## Revisión — Fase 3 (2026-12-01)

| Comprobación                                                                                        | Resultado |
| --------------------------------------------------------------------------------------------------- | --------- |
| RLS activado en `trips`, `trip_members`, `budget_blocks` + permisos por columna                     | ✅        |
| Tests de RLS contra el proyecto real (`npm run db:test`)                                            | ✅        |
| Realtime aplica las mismas políticas: cada usuario solo recibe cambios de sus viajes                | ✅        |
| Entradas validadas con Zod (formularios) y `check` en la BD (longitudes, fechas, importes, monedas) | ✅        |
| Respuestas del buscador de destinos validadas con Zod; solo se envía el texto buscado               | ✅        |
| `supabase db advisors`: arreglados un índice y políticas duplicadas (`tune_trips_policies`)         | ✅        |

**Avisos aceptados:**

- _authenticated_security_definer_function_executable_ en `join_trip`: es intencionado (ver arriba).
- _Leaked Password Protection_: igual que en la fase 2 (plan de pago).
- Un código de invitación no caduca: quien lo tenga puede unirse. Mejora futura: que quien organiza pueda regenerarlo.
- Si quien organiza borra su cuenta, el viaje se borra en cascada. Mejora futura: traspasar la organización.
- El buscador usa la API gratuita de Open-Meteo (uso no comercial). Si la app se publicara, cambiar de plan o de proveedor.

## Revisión — Fase 4 (2026-12-01)

| Comprobación                                                                                                       | Resultado |
| ------------------------------------------------------------------------------------------------------------------ | --------- |
| RLS + permisos por columna en `expenses` y `expense_shares`                                                        | ✅        |
| Tests SQL (`supabase/tests/expenses_rls.test.sql`): partes que no suman, personas o bloques ajenos, extraños, anon | ✅        |
| Respuestas de Frankfurter validadas con Zod; solo se envían códigos de moneda y una fecha                          | ✅        |
| Importes como enteros en unidades mínimas; repartos sin perder céntimos (tests)                                    | ✅        |
| `supabase db advisors`: sin avisos nuevos (solo índices aún sin usar)                                              | ✅        |

## Globo 3D (fase 5)

| Riesgo                                  | Mitigación                                                                        |
| --------------------------------------- | --------------------------------------------------------------------------------- |
| La CDN sirve un script modificado       | Versión fijada + **Subresource Integrity** (`sha384-…`): si cambia, no se ejecuta |
| Inyección al construir el HTML          | Solo números y colores propios; JSON con `<` escapado; test que lo comprueba      |
| Inyección en `injectJavaScript`         | Solo se interpolan coordenadas validadas (`isValidCoordinate`)                    |
| La página navega a otro sitio           | `onShouldStartLoadWithRequest` solo permite `about:` / `data:`                    |
| (web) El iframe accede a la sesión      | `sandbox="allow-scripts"` sin `allow-same-origin`: origen aislado                 |
| (web) Mensajes falsos de otras ventanas | Solo se aceptan mensajes cuyo `source` es nuestro iframe                          |

## Revisión — Fases 5, 6 y 7 (2026-12-02)

| Comprobación                                                                                                                           | Resultado |
| -------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| Globo: los mensajes "toqué el punto X" solo se aceptan si X es uno de los ids que enviamos                                             | ✅        |
| `scan-receipt`: solo usuarios con sesión (`@supabase/server`, `auth: 'user'`); sin sesión → 401 (probado)                              | ✅        |
| `scan-receipt`: el cliente de Supabase actúa como el usuario → la RLS decide si es del viaje                                           | ✅        |
| Límite de 30 escaneos por persona y día (`receipt_scans`: sin `update`/`delete`, no se puede borrar)                                   | ✅        |
| Clave de la IA solo en los secrets de la función; `supabase/functions/.env` ignorado por git y por Claude                              | ✅        |
| La foto no se guarda; entrada (uuid, base64, tamaño) y salida de la IA validadas con Zod (servidor y app)                              | ✅        |
| Errores de la IA devueltos como códigos propios, sin texto interno ni datos del usuario en los logs                                    | ✅        |
| Preferencia de tema leída de almacenamiento local y validada (valores desconocidos → por defecto)                                      | ✅        |
| `supabase db advisors`: sin avisos nuevos                                                                                              | ✅        |
| `npm audit --omit=dev`: 3 avisos moderados, todos de `minimatch` dentro de `@expo/fingerprint` (herramienta de build, no va en la app) | Aceptado  |

**Riesgo aceptado — inyección de instrucciones en la foto:** un ticket podría llevar texto escrito para engañar a
la IA. Aquí el daño posible es pequeño: la IA no tiene herramientas ni acceso a datos, su respuesta tiene que
encajar en un esquema fijo, y la persona revisa y asigna cada línea antes de guardar.

### `receipt_scans` (migración `20261201225201_create_receipt_scans.sql`)

| Acción          | Quién              | Regla                                                             |
| --------------- | ------------------ | ----------------------------------------------------------------- |
| Leer            | Cada usuario       | Solo sus filas (para contar cuántos tickets lleva hoy)            |
| Crear           | Miembros del viaje | `user_id = auth.uid()` (automático) y ser miembro del viaje       |
| Editar / borrar | Nadie              | Sin permisos: nadie puede borrar escaneos para saltarse el límite |

### `trip_messages` (migración `20261202202050_create_trip_messages.sql`)

| Acción | Quién              | Regla                                                                     |
| ------ | ------------------ | ------------------------------------------------------------------------- |
| Leer   | Miembros del viaje | `is_trip_member(trip_id)`                                                 |
| Crear  | Miembros           | `user_id = auth.uid()` (lo rellena la BD) y ser miembro; 1-500 caracteres |
| Editar | Nadie              | Sin permiso de `update`                                                   |
| Borrar | Autor              | Solo tus propios mensajes                                                 |

Tests: `supabase/tests/messages_rls.test.sql` (incluido en `npm run db:test`).

### Chat completo (migración `20261202211353_chat_reactions_replies_themes.sql`)

| Tabla / columna          | Regla                                                                                   |
| ------------------------ | --------------------------------------------------------------------------------------- |
| `trip_messages.body`     | Editar: solo el autor; `edited_at` lo pone la BD; ninguna otra columna se puede cambiar |
| `trip_messages.reply_to` | Solo puede citar un mensaje del mismo viaje (trigger)                                   |
| `message_reactions`      | Leer: miembros; crear/cambiar/quitar: solo la tuya; emoji de una lista cerrada          |
| `trip_chat_settings`     | Leer y cambiar: miembros; tema de una lista cerrada; `updated_by` lo pone la BD         |

Tests: `supabase/tests/chat_extras_rls.test.sql` (incluido en `npm run db:test`). Advisors: sin avisos nuevos.

## Revisión general (2026-12-03)

| Comprobación (en la BD real, solo lectura)                                        | Resultado  |
| --------------------------------------------------------------------------------- | ---------- |
| Tablas de `public` sin RLS                                                        | 0 ✅       |
| Tablas sin ninguna política                                                       | 0 ✅       |
| Permisos de `anon` sobre tablas                                                   | 0 ✅       |
| Funciones `SECURITY DEFINER` ejecutables por `anon`                               | 0 ✅       |
| Funciones sin `search_path` fijado                                                | 0 de 17 ✅ |
| Ejecutables por usuarios con sesión: solo `join_trip` y los ayudantes `private.*` | ✅         |
| Tests SQL de RLS (`npm run db:test`, 5 paquetes)                                  | ✅         |

| Comprobación (código)                                                                  | Resultado |
| -------------------------------------------------------------------------------------- | --------- |
| Solo URL + clave publishable en la app; ninguna clave secreta en el bundle web         | ✅        |
| Sin `eval`, `new Function`, `dangerouslySetInnerHTML` ni `console.log`                 | ✅        |
| Datos externos (Open-Meteo, Frankfurter, Wikimedia, IA) validados con Zod              | ✅        |
| **Arreglado:** el enlace del autor de la foto ahora solo abre páginas de Commons       | ✅ (test) |
| `npm audit --omit=dev`: solo `minimatch` en `@expo/fingerprint` (herramienta de build) | Aceptado  |

**Pendiente de configuración (no de código):** volver a activar _Confirm email_ en Supabase (se desactivó
para las pruebas) y configurar un SMTP propio antes de abrir la app a más gente.

### Liquidaciones y código de invitación (migraciones `expense_settlements` y `regenerate_invite_code`)

| Pieza                    | Regla                                                                                                                |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `settle_debt` (invoker)  | RLS y triggers de gastos aplican: quien llama, quien paga y quien cobra deben ser miembros; nadie se paga a sí mismo |
| `expenses.kind`          | `expense` o `settlement`; una liquidación nunca tiene bloque                                                         |
| `regenerate_invite_code` | Solo el organizador (`42501` si no); el código es siempre aleatorio                                                  |

Tests: `settlements_rls.test.sql` e `invite_code.test.sql` (en `npm run db:test`, 6 paquetes, todos pasan).
Avisos aceptados del revisor: `join_trip` y `regenerate_invite_code` (privilegiadas a propósito) y la protección de
contraseñas filtradas (plan de pago).

### Ronda del historial, portadas y cuenta (2026-12-03)

| Pieza                               | Regla                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------ |
| `trips.completed_at`                | Solo el organizador (política existente + permiso solo de esa columna); nunca en el futuro |
| Bucket `trip-covers` (privado)      | Ver: miembros del viaje. Subir/cambiar/borrar: organizador. JPEG/PNG/WebP, máx. 5 MB       |
| `trips.cover_photo_path`            | Debe estar dentro de la carpeta del propio viaje (check)                                   |
| `delete_my_account()` (definer)     | Sin parámetros: solo actúa sobre quien llama; borra el login y anonimiza el perfil         |
| `transfer_trip_ownership` (definer) | Solo el organizador; el nuevo debe ser miembro del viaje                                   |
| Recuperar contraseña                | Misma respuesta exista o no el email (no revela quién tiene cuenta)                        |

Tests: `trip_completed`, `delete_account`, `trip_covers`, `transfer_ownership` (10 paquetes en `npm run db:test`, todos pasan).
Avisos del revisor aceptados: las 4 funciones privilegiadas a propósito (`join_trip`, `regenerate_invite_code`,
`delete_my_account`, `transfer_trip_ownership`) y la protección de contraseñas filtradas (plan de pago).

### Búsqueda de lugares famosos (2026-12-03)

- Solo se envía el texto escrito y el idioma (validado con `/^[a-z]{2,3}$/` antes de usarlo en el subdominio de Wikipedia).
- Las respuestas de Wikipedia y Wikidata se validan con Zod; los ids de Wikidata (`Qd+`) y los códigos de país (`[A-Z]{2}`) se comprueban antes de usarlos.
- El nombre del destino sigue limitado (120 caracteres) y la base de datos mantiene sus checks.

### Invitados sin cuenta (2026-12-03)

| Pieza                    | Regla                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------ |
| `profiles.guest_trip_id` | Solo lo escriben las funciones; la app no tiene permiso de insertar perfiles               |
| `add_guest` (definer)    | Solo miembros del viaje; nombre de 1 a 50 caracteres; máximo 20 invitados por viaje        |
| `rename_guest` (definer) | Solo invitados (nunca un usuario real) y solo miembros de su viaje                         |
| `claim_guest` (definer)  | Solo miembros con cuenta de ese viaje; solo toca las filas de ese invitado                 |
| Ver invitados            | La política de siempre: solo ves perfiles de gente con la que compartes viaje              |
| Organizador              | Un invitado nunca puede serlo (`transfer_trip_ownership` y `delete_my_account` lo impiden) |

Riesgo aceptado: cualquier miembro puede decir "soy yo" de un invitado. Ya podía editar todos los gastos del viaje,
así que no gana permisos nuevos. Test: `supabase/tests/guests.test.sql` (11 paquetes en `npm run db:test`).

### Modo sin conexión (2026-12-03)

- Los datos guardados en el móvil (AsyncStorage) se borran al cerrar sesión o cambiar de cuenta (`SessionCacheGuard`).
  Antes de este cambio, la caché en memoria tampoco se vaciaba al cerrar sesión: arreglado.
- No se guardan las búsquedas ni los enlaces firmados de las portadas.
- `save_expense` acepta el id del móvil (`grant insert (id)`): reusar el id de un gasto ajeno solo provoca un error de
  clave duplicada; RLS sigue decidiendo qué gastos ves y editas. Test: `offline_expenses.test.sql` (12 paquetes).

### PayPal (2026-12-03)

- `profiles.paypal_username`: la ven los compañeros de viaje (política existente "read own and trip mates"), solo la
  cambia su dueño ("update own" + `grant update (paypal_username)`). Test: `paypal.test.sql` (13 paquetes): formato,
  compañero puede leer pero no cambiar, desconocido no lo ve.

### Plan del viaje (2026-12-03)

- `itinerary_items`, RLS: los miembros del viaje leen, crean, editan y borran (`private.is_trip_member(trip_id)`); nadie
  más ve nada. Columnas con permiso limitado (no se puede escribir `created_by`). Triggers: el día debe estar dentro del
  viaje, un plan no cambia de viaje y hay como mucho 300 por viaje. Test: `itinerary.test.sql` (14 paquetes).

### Revisión de seguridad — invitados, sin conexión, exportar, PayPal, plan, avisos, bienvenida, legal (2026-12-03)

- BD: 14 paquetes de tests en verde; advisors sin avisos nuevos (solo los ya aceptados: funciones definer de RPC y
  protección de contraseñas filtradas, que se activa en el panel).
- Arreglado en la revisión: los gastos pendientes de subir se enviaban al restaurar la copia del móvil, antes de
  comprobar de quién era. Ahora solo los envía `SessionCacheGuard` cuando la copia es del usuario actual.
- `save_expense` con id del móvil: un id ajeno no visible lleva al insert y falla por clave duplicada; uno visible de
  otro viaje falla por `trip_id`. No da acceso a nada que RLS no permitiera ya.
- Exportar: CSV con fórmulas neutralizadas y HTML escapado (tests). El archivo se crea en la caché de la app.
- PayPal: el usuario se valida en BD, en el formulario y al leerlo; el enlace siempre es `https://paypal.me/...`.
- Datos en el móvil (AsyncStorage / localStorage en web) sin cifrar, como la sesión de Supabase; se borran al cerrar
  sesión. Aceptado para esta app.

### Pasaporte y ranking (2026-12-03)

- `profiles.passport_public` (boolean, por defecto true): solo se concede `update` de esa columna, y la política de
  `profiles` ya limita a editar tu propio perfil (el test comprueba que Ana no puede cambiar el de Ben).
- `public.passport_leaderboard()`: SECURITY DEFINER porque los totales de un compañero incluyen viajes que RLS te
  oculta. Es seguro porque: exige sesión (`auth.uid()`, si no, error), `search_path = ''`, sin permiso para `anon`;
  solo devuelve a ti y a quien comparte al menos un viaje contigo, nunca invitados sin cuenta, solo a quien tiene el
  interruptor activado, y solo dos números por persona. Máximo 100 filas. Test: `supabase/tests/passport.test.sql`.
- `private.world_countries`: esquema privado, sin acceso desde la API.
- La ruleta del globo solo recibe coordenadas validadas y un código de 2 letras mayúsculas (`isCountryCode`), y el
  parámetro `?stamp=` solo abre la ceremonia de viajes tuyos ya finalizados.
- Política de privacidad actualizada (quién ve el ranking y cómo ocultarlo).
