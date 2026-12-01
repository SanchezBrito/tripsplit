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
| Leer (`select`)   | Usuarios con sesión | Solo su propio perfil: `auth.uid() = id`                                                                                                     |
| Editar (`update`) | Usuarios con sesión | Solo su propio perfil (`USING` + `WITH CHECK`), y solo las columnas `display_name`, `avatar_url`, `preferred_language`, `preferred_currency` |
| Crear (`insert`)  | Nadie desde la app  | Lo crea el trigger `on_auth_user_created` al registrarse                                                                                     |
| Borrar (`delete`) | Nadie desde la app  | Se borra en cascada al eliminar el usuario de Auth                                                                                           |
| Anónimos          | Sin acceso          | `revoke all ... from anon`                                                                                                                   |

- La función del trigger usa `SECURITY DEFINER` (necesario: Auth no tiene permisos sobre `public`), pero con
  `search_path = ''`, solo inserta la fila del usuario recién creado y nadie puede ejecutarla directamente.
- `raw_user_meta_data` (editable por el usuario) solo se usa como nombre inicial, recortado a 50 caracteres,
  **nunca** para decidir permisos.
- Pendiente (fase 3): política para leer el perfil de las personas con las que compartes un viaje.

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

## Globo 3D (fase 5)

| Riesgo                                  | Mitigación                                                                        |
| --------------------------------------- | --------------------------------------------------------------------------------- |
| La CDN sirve un script modificado       | Versión fijada + **Subresource Integrity** (`sha384-…`): si cambia, no se ejecuta |
| Inyección al construir el HTML          | Solo números y colores propios; JSON con `<` escapado; test que lo comprueba      |
| Inyección en `injectJavaScript`         | Solo se interpolan coordenadas validadas (`isValidCoordinate`)                    |
| La página navega a otro sitio           | `onShouldStartLoadWithRequest` solo permite `about:` / `data:`                    |
| (web) El iframe accede a la sesión      | `sandbox="allow-scripts"` sin `allow-same-origin`: origen aislado                 |
| (web) Mensajes falsos de otras ventanas | Solo se aceptan mensajes cuyo `source` es nuestro iframe                          |
