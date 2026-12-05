# NeoFin

NeoFin es una app móvil de finanzas personales en español. Permite registrar gastos e ingresos en dólares estadounidenses, consultar movimientos y explorar presupuestos y reportes con datos de demostración. Los movimientos que agregues se conservan en memoria durante la sesión. Al reiniciar la app se recuperan los datos iniciales.

## Instalar y ejecutar

Usa Node.js 22 LTS, versión 22.13.0 o posterior de la rama 22, y pnpm 11.19.0. NeoFin usa Expo SDK 57 y React Native 0.86. [Requisitos de Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/)

Si necesitas instalar pnpm, ejecuta `npm install --global pnpm@11.19.0`. Desde la raíz del repositorio, entra en la aplicación e instala sus dependencias.

```sh
cd mobile
pnpm install --frozen-lockfile
```

Ejecuta los comandos de Expo y EAS desde `mobile/`. Para la primera ejecución, prepara un destino y ejecuta el comando de su fila. Expo compila la aplicación, la instala y arranca Metro para servir el código JavaScript.

| Destino | Preparación | Comando |
| --- | --- | --- |
| Android | Configura Android Studio, el SDK de Android 36 y el JDK. Inicia un emulador o conecta un dispositivo con depuración USB. | `pnpm run android` |
| iOS | En macOS, instala Xcode 26.4 o posterior, CocoaPods y un simulador de iOS 16.4 o posterior. | `pnpm run ios` |

En sesiones posteriores, ejecuta `pnpm start` para iniciar Metro y abre la app de desarrollo ya instalada. Vuelve a compilar si cambian dependencias o configuración nativas. El script `pnpm run web` está definido, pero el proyecto no declara `react-dom` ni `react-native-web`. La instalación descrita aquí cubre Android e iOS.

Si moviste una instalación existente y Xcode indica que falta `React-VFS.yaml` en la ubicación anterior, regenera las rutas de CocoaPods. Desde `mobile/`, ejecuta `pod install --project-directory=ios` y vuelve a ejecutar `pnpm run ios`.

## Registrar el primer gasto

1. En **Resumen**, toca el botón central **+**. El formulario se abre en modo gasto.
2. Introduce **85.50** en **Monto a pagar** y **Café de prueba** en **Concepto o fuente**. Puedes elegir categoría y método de pago.
3. Toca **Guardar gasto** para volver. Abre **Transacciones**, selecciona **Gastos** y escribe **Café de prueba** en el buscador. Comprueba que aparece el movimiento con el importe negativo.
4. En **Presupuestos**, consulta los límites por categoría y el cumplimiento por periodo. En **Reportes**, explora los gráficos de gasto por categoría y método de pago. Estas vistas incluyen series de demostración.

## Orientarse en el proyecto

La aplicación móvil mantiene su propio paquete y lockfile en [mobile/](mobile/). La futura carpeta hermana `api/` alojará el backend de almacenamiento.

| Ubicación | Contenido |
| --- | --- |
| [mobile/app/](mobile/app/) | Rutas de Expo Router, pestañas y formulario de nueva transacción. |
| [mobile/src/components/](mobile/src/components/) | Contenedores de pantalla, controles, filas y gráficos compartidos. |
| [mobile/src/store/](mobile/src/store/) y [mobile/src/data/](mobile/src/data/) | Estado de sesión con Zustand y datos iniciales. |
| [mobile/src/lib/](mobile/src/lib/) | Formato de moneda y fechas, tipos de iconos y utilidades de estilo. |
| [mobile/design-reference/](mobile/design-reference/) | Referencias visuales por pantalla. |

Para diseñar o modificar una pantalla, consulta la [guía de diseño de NeoFin](DESIGN.md).
