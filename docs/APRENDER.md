# Aprender TripSplit desde cero

Guía para entender cómo está hecha la app, pensada para alguien que viene de **Java y Android Studio**.
Léela en orden la primera vez; luego úsala como consulta. Todos los archivos que se nombran existen: ábrelos en
VS Code con **Ctrl+P** y escribiendo su nombre.

---

## 1. Tres palabras antes de empezar

| Palabra       | Qué es                                                                                     | Ejemplo que ya conoces                                                         |
| ------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| **Lenguaje**  | Las reglas para escribir instrucciones.                                                    | Java                                                                           |
| **Librería**  | Código hecho por otros que **tú llamas** cuando lo necesitas.                              | `Math.round()`, Gson para leer JSON                                            |
| **Framework** | Código hecho por otros que **te llama a ti**: pone la estructura y tú rellenas los huecos. | El SDK de Android: tú escribes `onCreate()` y Android decide cuándo ejecutarlo |

La diferencia clave entre librería y framework: con una librería mandas tú; con un framework manda él y tú
encajas tu código donde te dice.

---

## 2. ¿Por qué TypeScript y no Java?

### Qué es TypeScript

**JavaScript** es el lenguaje que entienden todos los navegadores del mundo. Es muy flexible, pero no tiene tipos:
puedes meter un texto donde iba un número y no te enteras hasta que la app falla.

**TypeScript** es JavaScript + tipos, como en Java. Escribes TypeScript, y antes de ejecutarlo se comprueba y se
convierte en JavaScript normal.

```ts
// Java
int amount = 8400;
String name = "Cena";

// TypeScript
const amount: number = 8400;
const name: string = 'Cena';
```

### Las razones de elegirlo para esta app

1. **Un solo código para iPhone, Android y web.** Con Java (o Kotlin) solo haces apps de Android. Para iPhone
   necesitarías Swift y un Mac, y para la web otro proyecto en JavaScript. Tú no tienes Mac, y querías iPhone + web.
2. **JavaScript funciona en todas partes.** En el navegador, dentro del móvil (React Native lleva un motor de
   JavaScript llamado Hermes) y en el servidor (la función que lee los tickets con IA,
   `supabase/functions/scan-receipt/`, también es TypeScript). Un lenguaje para todo el proyecto.
3. **Expo Go.** Para probar en tu iPhone sin Mac ni cuenta de pago de Apple, la app tiene que ser JavaScript: Expo
   Go es una app que ya trae todo lo nativo y solo descarga tu código JavaScript.
4. **Los tipos te protegen**, igual que en Java. `npm run typecheck` revisa todo el proyecto y te dice, por ejemplo,
   que has pasado un texto a una función que esperaba un número.
5. **Trabajo.** React y React Native con TypeScript es de lo más pedido en ofertas de frontend y móvil.

### Lo que pierdes

- Java/Kotlin dan acceso directo a todo Android y son más rápidos en tareas pesadas. Para una app como esta no se
  nota.
- Hay que aprender un lenguaje nuevo, pero se parece mucho a Java en lo básico.

### Chuleta Java → TypeScript

| Java                                             | TypeScript                                                     |
| ------------------------------------------------ | -------------------------------------------------------------- |
| `int x = 5;`                                     | `let x = 5;` (cambia) · `const x = 5;` (no cambia)             |
| `String s = "hola";`                             | `const s = 'hola';`                                            |
| `List<String> l = new ArrayList<>();`            | `const l: string[] = [];`                                      |
| `public int sum(int a, int b) { return a + b; }` | `function sum(a: number, b: number): number { return a + b; }` |
| Lambda `(a, b) -> a + b`                         | Función flecha `(a, b) => a + b`                               |
| `class Expense { String name; int amount; }`     | `type Expense = { name: string; amount: number };`             |
| `null`                                           | `null` y `undefined` (sin valor todavía)                       |
| `"Hola " + name`                                 | `` `Hola ${name}` `` (comillas invertidas)                     |
| `import java.util.List;`                         | `import { formatMoney } from '@/lib/money';`                   |
| `public`                                         | `export` (lo que otros archivos pueden usar)                   |
| `list.stream().filter(...).map(...)`             | `list.filter(...).map(...)`                                    |

`@/` significa "la carpeta `src/`". Así `@/lib/money` es `src/lib/money.ts`.

**Mira un archivo sencillo:** `src/lib/money.ts`. Son funciones pequeñas, como métodos estáticos de Java.

---

## 3. React: pantallas hechas de piezas

En Android tenías un **XML** para el diseño y una **Activity** en Java para la lógica. En React las dos cosas
van juntas en un **componente**: una función que devuelve lo que se ve.

```tsx
function Greeting({ name }: { name: string }) {
  return <Text>Hola, {name}</Text>;
}

// Y se usa como una etiqueta:
<Greeting name="Alex" />;
```

Los archivos que mezclan código y etiquetas acaban en **`.tsx`** (TypeScript + etiquetas). Los que solo tienen
lógica acaban en **`.ts`**.

Cuatro ideas para entender cualquier pantalla:

| Idea                    | Qué es                                                                                                          | En Android sería…                                      |
| ----------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| **Componente**          | Una función que dibuja un trozo de pantalla.                                                                    | Un layout XML + su clase                               |
| **Props**               | Los datos que le pasas desde fuera: `<Button label="Guardar" />`.                                               | Parámetros del constructor                             |
| **Estado** (`useState`) | Datos que cambian; cuando cambian, React **vuelve a dibujar** solo.                                             | Cambiar un campo y llamar a `setText()` tú mismo       |
| **Hook** (`useAlgo`)    | Función especial que empieza por `use` y da "poderes" a un componente: estado, datos de internet, traducciones… | Los métodos del ciclo de vida (`onCreate`, `onResume`) |

La gran diferencia con Android: **no cambias la pantalla a mano**. Cambias los datos (el estado) y React redibuja.

**Mira:** `src/components/button.tsx` (un botón reutilizable con sus variantes) y cómo se usa en
`src/app/settings.tsx`.

---

## 4. React Native y Expo

- **React** nació para la web: dibuja HTML.
- **React Native** es React para móviles: tus `<View>` y `<Text>` se convierten en vistas **nativas** de verdad de
  iPhone y Android, no en una web metida en una app. En la web se convierten en HTML.
- **Expo** es el kit encima de React Native: cámara, vibración, notificaciones, fuentes, navegación, Expo Go y la
  publicación de la web. Te ahorra Android Studio y Xcode.
- **Expo Router** decide las pantallas a partir de las carpetas: **cada archivo de `src/app/` es una pantalla.**

| Archivo                          | Pantalla                                                    |
| -------------------------------- | ----------------------------------------------------------- |
| `src/app/index.tsx`              | Inicio                                                      |
| `src/app/settings.tsx`           | Ajustes                                                     |
| `src/app/trips/[id].tsx`         | Un viaje (`[id]` = el id cambia: `/trips/abc123`)           |
| `src/app/trips/[id]/expense.tsx` | Añadir o editar un gasto                                    |
| `src/app/_layout.tsx`            | El "marco" de todas las pantallas: quién puede entrar dónde |

En Android registrabas cada Activity en el `AndroidManifest.xml`; aquí basta con crear el archivo.

---

## 5. Supabase: el servidor

La app necesita guardar los datos en internet para que todo el grupo vea lo mismo. **Supabase** te da eso sin
programar un servidor:

| Pieza                        | Qué hace en TripSplit                                                                                                                                       |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **PostgreSQL**               | La base de datos: tablas `trips`, `expenses`, `messages`… Se habla con ella en **SQL**.                                                                     |
| **Auth**                     | Registro, inicio de sesión, recuperar contraseña.                                                                                                           |
| **RLS** (Row Level Security) | Reglas **dentro** de la base de datos: "solo ves los viajes en los que participas". Aunque alguien manipule la app, la base de datos no le da datos ajenos. |
| **Realtime**                 | Avisa a los móviles cuando algo cambia (el chat, un gasto nuevo).                                                                                           |
| **Storage**                  | Guarda archivos: fotos de portada y de tickets.                                                                                                             |
| **Edge Functions**           | Pequeños programas en el servidor. `scan-receipt` llama a la IA con una clave secreta que nunca está en la app.                                             |

**Migraciones** (`supabase/migrations/`): cada cambio de la base de datos es un archivo `.sql` con fecha, que se
aplica en orden. Es como el historial de Git, pero para las tablas. Nunca se cambian tablas a mano.

**Mira:** `supabase/migrations/20261201223714_create_expenses.sql`. Verás `create table`, las restricciones
(`check`) y las políticas RLS (`create policy`).

---

## 6. Las otras librerías (y para qué sirve cada una)

| Librería            | Para qué                                                                                          | Archivo donde verla                                    |
| ------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| **TanStack Query**  | Pide datos a Supabase, los guarda en memoria y los refresca solo.                                 | `src/features/expenses/use-expenses.ts`                |
| **Zod**             | Valida lo que escribe el usuario antes de enviarlo ("el nombre no puede estar vacío").            | `src/features/trips/schemas.ts`                        |
| **i18next**         | Los textos en 4 idiomas. En el código pones `t('home.title')` y sale el texto del idioma elegido. | `src/i18n/locales/es.json`                             |
| **Reanimated**      | Animaciones fluidas que no se traban aunque la app esté ocupada.                                  | `src/components/progress-bar.tsx`                      |
| **Gesture Handler** | Gestos: deslizar un gasto para borrarlo.                                                          | `src/components/swipe-row.tsx`                         |
| **lucide**          | Los iconos (una sola familia).                                                                    | Cualquier `import { Plus } from 'lucide-react-native'` |
| **globe.gl**        | La bola del mundo 3D, dentro de una "mini web" en la app.                                         | `src/features/globe/globe-html.ts`                     |
| **Jest**            | Los tests automáticos.                                                                            | Cualquier archivo `.test.ts`                           |

---

## 7. Mapa de carpetas

```
tripsplit/
├── src/
│   ├── app/          Pantallas (cada archivo = una pantalla)
│   ├── components/   Piezas reutilizables: botón, tarjeta, barra de progreso…
│   ├── features/     La lógica, por tema:
│   │   ├── auth/         inicio de sesión
│   │   ├── trips/        viajes, presupuesto, la pantalla del viaje con pestañas
│   │   ├── expenses/     gastos, repartos, quién debe a quién
│   │   ├── receipts/     escanear tickets
│   │   ├── chat/         chat del viaje
│   │   ├── itinerary/    plan día a día
│   │   ├── passport/     pasaporte, sellos y ranking
│   │   ├── globe/        la bola del mundo
│   │   ├── offline/      guardar gastos sin internet
│   │   └── tutorial/     la guía con burbujas y el viaje de ejemplo
│   ├── lib/          Utilidades generales: dinero, fechas, conexión con Supabase
│   ├── theme/        Colores, fuentes, espacios y animaciones de TODA la app
│   └── i18n/         Traducciones (es, en, ca, fr)
├── supabase/
│   ├── migrations/   La base de datos, cambio a cambio
│   ├── functions/    Código que corre en el servidor (IA de tickets)
│   └── tests/        Tests de seguridad de la base de datos
├── docs/             PRODUCT, ARCHITECTURE, DESIGN, DECISIONS, PROGRESS, SECURITY y esta guía
├── marketing/        El anuncio animado
├── package.json      Lista de librerías y comandos (como el build.gradle de Android)
└── app.json          Configuración de la app: nombre, icono, permisos (como el AndroidManifest)
```

**Regla del proyecto:** `src/app/` solo tiene pantallas; las piezas van a `components/` y la lógica a
`features/`. Cada archivo con lógica tiene su test al lado: `money.ts` + `money.test.ts`.

---

## 8. El recorrido de un gasto, paso a paso

Qué pasa desde que pulsas **"Guardar gasto"** hasta que tus amigos lo ven:

1. **La pantalla** — `src/app/trips/[id]/expense.tsx`. Guarda en estado (`useState`) lo que escribes: importe,
   quién pagó, para quién…
2. **El dinero en céntimos** — `src/lib/money.ts`. "84,00 €" se guarda como `8400`. Nunca decimales: `0.1 + 0.2`
   no da exactamente `0.3` en ningún lenguaje, y con dinero eso es un error.
3. **El reparto** — `src/features/expenses/build-shares.ts`. Calcula cuánto le toca a cada uno (a partes iguales,
   por porcentajes o por importes) y que la suma cuadre al céntimo. Tiene tests en `build-shares.test.ts`.
4. **El envío** — `src/features/expenses/use-expenses.ts` (`useSaveExpense`). Primero muestra el gasto en
   pantalla **antes** de que responda el servidor ("actualización optimista") y luego llama a…
5. **La API** — `src/features/expenses/api.ts` (`saveExpense`), que llama a una función de la base de datos.
6. **La base de datos** — `save_expense` en `supabase/migrations/…_idempotent_save_expense.sql`. Guarda el gasto y
   sus partes de una vez (o todo o nada). Las políticas RLS comprueban que eres del viaje.
7. **Los demás móviles** — Realtime avisa del cambio y TanStack Query vuelve a pedir los gastos.
8. **Quién debe a quién** — `src/features/expenses/settle-up.ts` calcula el mínimo de transferencias y la pestaña Cuentas lo
   enseña.

Si entiendes este recorrido, entiendes el 80 % de la app: casi todo sigue el mismo camino
**pantalla → hook → api → base de datos**.

---

## 9. Herramientas y comandos

| Comando              | Qué hace                                                    | Equivalente en Android           |
| -------------------- | ----------------------------------------------------------- | -------------------------------- |
| `npm install`        | Descarga las librerías de `package.json` a `node_modules/`. | Gradle sync                      |
| `npx expo start`     | Arranca la app. QR para Expo Go; `w` para la web.           | Run ▶                            |
| `npm run typecheck`  | Busca errores de tipos en todo el proyecto.                 | Los subrayados rojos al compilar |
| `npm run lint`       | Busca malas prácticas.                                      | Lint de Android Studio           |
| `npm test`           | Pasa los tests.                                             | JUnit                            |
| `npm run check`      | Todo lo anterior junto. Debe pasar antes de cada commit.    | —                                |
| `git commit`         | Guarda una "foto" de los cambios con un mensaje.            | VCS → Commit                     |
| `npm run deploy:web` | Publica la web en internet.                                 | —                                |

**npm** es el gestor de librerías de JavaScript (como Maven/Gradle). **Node.js** es lo que ejecuta JavaScript en
tu ordenador para estas herramientas.

---

## 10. Ejercicios (de más fácil a más difícil)

Arranca `npx expo start` con la app abierta en tu iPhone y haz uno cada vez. Para deshacer un cambio:
`git checkout -- <archivo>`.

1. **Cambiar un texto.** En `src/i18n/locales/es.json` busca `"title": "Tus viajes"` y cámbialo. Guarda y mira el
   inicio.
2. **Cambiar un color.** En `src/theme/theme-options.ts`, dentro del tema que tengas elegido en Ajustes (`dia`,
   `costa` o `noche`), cambia `accent` por otro color (por ejemplo `'#FF5FA2'`). Todos los botones principales
   cambian a la vez: para eso sirve un sistema de diseño.
3. **Leer un test.** Abre `src/lib/money.test.ts`, cambia un resultado esperado y ejecuta `npm test`: verás cómo
   falla. Déjalo como estaba.
4. **Seguir un botón.** En `src/app/settings.tsx`, haz Ctrl+clic en `AccountSection` y sigue el camino hasta el
   botón de cerrar sesión. Dibuja en un papel qué archivos has recorrido.
5. **Recorrer un gasto.** Sigue el apartado 8 abriendo cada archivo. Pon un `console.log(input)` en `saveExpense`
   (`src/features/expenses/api.ts`), guarda un gasto y mira la terminal.

---

## 11. Glosario

| Palabra               | Significado                                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------------- |
| **API**               | La forma de hablar con otro programa (aquí, con Supabase).                                                  |
| **Async / await**     | Esperar algo que tarda (una respuesta de internet) sin congelar la app. Como un callback, pero más legible. |
| **Bundle**            | Todo tu código empaquetado en un archivo para el móvil o la web.                                            |
| **Commit**            | Una foto guardada del proyecto en Git, con un mensaje (`feat:`, `fix:`…).                                   |
| **Componente**        | Función que dibuja un trozo de pantalla.                                                                    |
| **Deploy**            | Publicar la app o la web para que otros la usen.                                                            |
| **Edge Function**     | Programa pequeño en el servidor de Supabase.                                                                |
| **Hook**              | Función que empieza por `use` y da estado o datos a un componente.                                          |
| **i18n**              | "Internacionalización": la app en varios idiomas (18 letras entre la i y la n).                             |
| **JSX / TSX**         | Las etiquetas tipo HTML dentro del código (`<Text>Hola</Text>`).                                            |
| **Migración**         | Archivo SQL con un cambio de la base de datos, aplicado en orden.                                           |
| **Mutation**          | Una petición que cambia datos (guardar, borrar). La que solo lee es una _query_.                            |
| **Props**             | Datos que se le pasan a un componente.                                                                      |
| **RLS**               | Reglas de seguridad por fila dentro de la base de datos.                                                    |
| **Schema (Zod)**      | La "forma" que deben tener unos datos para ser válidos.                                                     |
| **SDK**               | El paquete de herramientas de una plataforma. Expo SDK 58 = la versión de Expo.                             |
| **SQL**               | El lenguaje de las bases de datos (`select`, `insert`, `create table`).                                     |
| **Estado**            | Datos de un componente que, al cambiar, hacen que se redibuje.                                              |
| **Test**              | Código que comprueba que otro código hace lo que debe.                                                      |
| **Token (de diseño)** | Un valor con nombre (color, espacio) en `src/theme/`, para no repetir números sueltos.                      |
| **Tipo**              | La "forma" de un dato: `number`, `string`, `Expense`…                                                       |
