# Instrucciones para trabajar en NeoFin

La raíz del repositorio contiene las guías y la configuración de herramientas. La raíz de la aplicación es `mobile/`. Desde allí se ejecutan pnpm, Expo y EAS.

Antes de escribir código móvil, lee la [documentación de Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/). El proyecto usa Expo Router, React Native y TypeScript en modo estricto. Para instalar dependencias con pnpm o ejecutar la app en Android o iOS, sigue el [README](README.md).

## Pantallas y navegación

- Antes de crear o modificar una pantalla, consulta [DESIGN.md](DESIGN.md). Allí encontrarás los componentes compartidos, los estilos del tema y los criterios de revisión en dispositivo.
- Define las rutas en `mobile/app/`. Si agregas o renombras una pestaña, revisa tanto `mobile/app/(tabs)/_layout.tsx` como [TabBar](mobile/src/components/TabBar.tsx). El primero registra el nombre y el título de la ruta. La barra asigna los iconos y coloca el botón central **+**, que abre el formulario de nueva transacción.
- Escribe en español los textos visibles y las etiquetas de accesibilidad. Usa las [funciones de formato](mobile/src/lib/format.ts) para mostrar moneda en USD, fechas y porcentajes con las convenciones existentes.

## Datos y estado

Los [datos de demostración](mobile/src/data/mock.ts) alimentan tanto los almacenes de Zustand como algunas vistas de reportes. Antes de cambiar una cifra o un gráfico, comprueba de dónde obtiene sus datos la pantalla. Para registrar movimientos, reutiliza la acción del [almacén de transacciones](mobile/src/store/transactions.ts) que ya usa el formulario. Recibe un importe positivo y deriva el signo según el tipo de movimiento. El estado vive en memoria durante la sesión.

## Verificar un cambio

- Para cambios en TypeScript, ejecuta `pnpm exec tsc --noEmit` desde `mobile/` con las dependencias instaladas.
- Para cambios de interfaz, recorre el flujo afectado en Android o iOS y aplica las comprobaciones de [DESIGN.md](DESIGN.md). Si cambias el registro de movimientos, guarda un gasto desde **+** y búscalo en **Transacciones**. Comprueba el concepto, el importe y el signo.
- Al entregar, indica qué comprobaciones ejecutaste y qué plataforma probaste, si corresponde.
