# Probar INVFriend con datos aislados

Desde la raíz, instala las dependencias con `npm ci --legacy-peer-deps`. Necesitas Node, npm y Java. Usa tres terminales PowerShell. Este modo usa el proyecto ficticio `demo-invfriend`. No escribas credenciales reales en el emulador.

1. Inicia los emuladores con `npx --yes firebase-tools@14.27.0 emulators:start --only "auth,firestore,storage" --project demo-invfriend`.
2. Arranca la API con las siguientes variables en la segunda terminal. Vuelve a compilar y reiniciar si modificas el servidor.

```powershell
$env:GCLOUD_PROJECT='demo-invfriend'
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'
$env:FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9099'
$env:PORT='3100'
npm run build -w backend
node backend/dist/index.js
```

3. En la tercera terminal ejecuta `npm start -w frontend -- --configuration local --port 4210`. Abre http://localhost:4210 y comprueba el aviso del emulador. El modo development normal utiliza el proyecto real.

Con los servidores activos, `node backend/test/invitations.local.mjs` crea cuentas y grupos efímeros y verifica permisos, caducidad, renovación, desactivación, invitación por correo, solicitudes simultáneas, imagen en Storage y sorteo. Al final imprime un código para probar desde Grupos o desde `/unirse/CODIGO`.

Para comprobar la interfaz, crea un grupo y comparte el enlace en una segunda sesión del navegador. Pulsa Unirme, crea una cuenta de prueba con el proveedor simulado de Google y comprueba que vuelves al grupo. Recarga la ficha. Desde la cuenta inicial verifica la foto y los participantes. Los datos se descartan al cerrar los emuladores sin exportarlos.
