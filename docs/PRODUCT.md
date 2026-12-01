# TripSplit — Producto

> Nombre provisional.

## Visión

App para organizar el **presupuesto de viajes en grupo** (familia, pareja, amigos) y repartir los gastos.
Muy visual, estilo "app de influencer": fácil de usar y que luzca en un vídeo de 30 segundos para redes.

## Usuarios

Grupos pequeños que viajan juntos. Todos los participantes de un viaje ven y editan lo mismo **en tiempo real**.

## Pantallas

### 1. Home

- Cabecera: avatar (cambiar cuenta, cerrar sesión), amigos, añadir gente y botón "+" para crear viaje.
- **Globo terráqueo 3D** interactivo con todos los destinos marcados. Se gira con el dedo.
- **Tarjetas de viaje**: bandera (emoji a partir del código ISO del país), nombre, fechas y avatares de los participantes.
  Al tocar una, se abre el viaje con una transición animada.

### 2. Crear viaje

- Buscador de destino → **el globo gira hasta el sitio y lo marca** (el momento "wow").
- Nombre, fechas, participantes, moneda y presupuesto inicial.

### 3. Detalle del viaje

- Datos del viaje y **presupuesto en bloques** (vuelos, alojamiento, comida, transporte, ocio y bloques personalizados).
- Cada bloque es una tarjeta: icono, importe previsto, gastado y barra de progreso.
- Al tocar un bloque se abre el detalle (bottom sheet o pantalla) con sus gastos y su descripción.
- Compartido en tiempo real: todos pueden ver, crear, editar y borrar.

### 4. Gastos imprevistos y balance

- Botón rápido para añadir un gasto no planeado:
  - **Individual**: no se reparte.
  - **Compartido**: se reparte a partes iguales, por porcentajes o por importes.
- **Balance**: quién debe a quién, con el **mínimo número de transferencias**.

### 5. Ticket con IA (fase posterior)

- Foto del ticket → la IA extrae platos y precios → se arrastran los avatares a lo que pidió cada uno → se crea el gasto repartido.

## Requisitos generales

- **Multidioma** desde el día 1: castellano, inglés y catalán.
- **Multimoneda**: cada viaje tiene su moneda; importes en enteros (céntimos).
- **Responsive**: pensado para móvil, pero se ve bien en web.
- Funciona en **Expo Go** (iPhone) y en el navegador.

## Fases

1. **Setup**: proyecto, dependencias, estructura, i18n, sistema de diseño, documentos y git.
2. **Auth + Home**: login/registro con Supabase y home con tarjetas (sin globo).
3. **Viajes y bloques de presupuesto**: CRUD completo, compartido y en tiempo real.
4. **Gastos y balances**: individuales y compartidos, repartos y "quién debe a quién", con tests.
5. **Globo 3D**: globo interactivo, buscador y animación de giro hasta el destino.
6. **Ticket con IA**: Storage + Edge Function + interfaz para asignar platos.
7. **Pulido**: animaciones, estados vacíos, accesibilidad, README con GIFs y despliegue web.
