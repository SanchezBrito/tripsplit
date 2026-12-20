# TripSplit

App para organizar el presupuesto de un viaje en grupo y repartir los gastos. Funciona en iPhone, Android y web.

**Pruébala:** https://brito-06-tripsplit.expo.app

## Por qué existe

Es mi primer proyecto personal hecho con IA. Lo estoy desarrollando con ayuda de **Claude Code** para aprender cómo se construye una app real de principio a fin: lenguaje nuevo para mí (TypeScript), app móvil, base de datos y publicación en la web.

No soy experto en estas tecnologías: las estoy aprendiendo con este proyecto. Lo que voy entendiendo lo apunto en [`docs/APRENDER.md`](docs/APRENDER.md).

## Qué hace

- Crear un viaje, invitar al grupo con un código y poner un presupuesto.
- Apuntar gastos y repartirlos entre quien toque.
- Ver quién debe a quién.
- Leer un ticket con IA a partir de una foto (en pruebas).

## Con qué está hecha

Expo y React Native · TypeScript · Supabase (base de datos y usuarios) · Claude (lectura de tickets).

## Arrancarla en local

```bash
npm install
npx expo start
```

Sin claves, la app arranca en modo demo con datos de ejemplo. Escanea el QR con Expo Go o pulsa `w` para abrirla en el navegador.
