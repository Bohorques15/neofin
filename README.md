# NeoFin

NeoFin es una app móvil de finanzas personales en español. Permite registrar ingresos y gastos en USD, administrar cuentas y categorías, definir presupuestos mensuales o quincenales y consultar reportes. Cada usuario tiene su propia cartera. Los datos se conservan en SQLite en el servidor de Fastify.

## Instalar y ejecutar

Usa Node.js 22 LTS (22.13.0 o posterior de la rama 22) y pnpm 11.19.0. La app usa Expo SDK 57, React Native 0.86 y Expo Router. [Requisitos de Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/)

Desde la raíz del repositorio:

```sh
pnpm --dir api install --frozen-lockfile
pnpm --dir mobile install --frozen-lockfile
```

### Iniciar la API

Genera un secreto una vez con `openssl rand -hex 32` y guárdalo localmente. Desde `api/`, inicia Fastify con ese valor:

```sh
JWT_SECRET='PEGA_AQUÍ_TU_SECRETO' pnpm dev
```

Usa el mismo secreto entre reinicios para conservar las sesiones vigentes. La API escucha en el puerto 3000 y aplica las migraciones al arrancar. El archivo predeterminado es `api/neofin.sqlite` cuando ejecutas el comando desde `api/`. Puedes definir `SQLITE_PATH` para elegir otra ubicación. En un despliegue, usa un volumen persistente.

Comprueba que la API responde con `curl http://127.0.0.1:3000/health`. Debe devolver `{"ok":true}`.

### Iniciar Expo

Copia [mobile/.env.example](mobile/.env.example) a `mobile/.env` y ajusta `EXPO_PUBLIC_API_URL` a tu destino:

| Destino | URL de la API | Preparación |
| --- | --- | --- |
| Simulador de iOS | `http://127.0.0.1:3000` | Instala Xcode 26.4 o posterior, CocoaPods y un simulador de iOS 16.4 o posterior. |
| Emulador de Android | `http://10.0.2.2:3000` | Configura Android Studio, el SDK de Android 36 y el JDK. |
| Teléfono físico | `http://IP_LOCAL_DEL_MAC:3000` | Conecta el teléfono y el Mac a la misma red e inicia Fastify con `HOST=0.0.0.0`. |

Desde `mobile/`, ejecuta `pnpm run ios` o `pnpm run android` para compilar e instalar la app. En sesiones posteriores, ejecuta `pnpm start` y abre la app instalada. Reinicia Metro si cambias `mobile/.env` y vuelve a compilar si cambias dependencias o configuración nativas. Ejecuta EAS también desde `mobile/`.

## Probar el flujo principal

1. Crea una cuenta de usuario e inicia sesión. La primera apertura inicializa la cartera y su catálogo de categorías.
2. En **Cuentas**, agrega una cuenta financiera. Desde **+**, registra un gasto con un concepto, importe y método de pago.
3. Busca el movimiento en **Transacciones** y comprueba el concepto, el importe negativo y el saldo. Cierra y vuelve a abrir la app para comprobar que el movimiento sigue disponible.
4. Crea un período y asigna un límite a una categoría en **Presupuestos**. Comprueba que los movimientos del período se reflejan en el gasto y que **Reportes** muestra los totales y desgloses del mes.

La API emite JWT de un día. Expo conserva el token en SecureStore en Android e iOS. El flujo de guardado se probó en dispositivo. La recuperación de contraseña queda pendiente.

## Orientarse en el proyecto

| Ubicación | Contenido |
| --- | --- |
| [api/src/](api/src/) y [api/migrations/](api/migrations/) | Fastify, autenticación JWT, módulos por recurso y migraciones SQLite. |
| [mobile/app/](mobile/app/) y [mobile/src/components/](mobile/src/components/) | Rutas de Expo Router y componentes compartidos. |
| [mobile/src/lib/](mobile/src/lib/) y [mobile/src/store/](mobile/src/store/) | Cliente HTTP, consultas con TanStack Query y estado de interfaz con Zustand. |
| [DESIGN.md](DESIGN.md) y [referencias visuales](mobile/design-reference/) | Criterios de diseño y revisión en dispositivo. |

## Comprobaciones

Ejecuta `pnpm exec tsc --noEmit` en cada paquete. Para probar registro, inicio de sesión, aislamiento de carteras y operaciones financieras con SQLite en memoria, ejecuta desde `api/`:

```sh
node --import tsx --test test/sqlite.test.mjs
```
