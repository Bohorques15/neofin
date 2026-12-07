# Instrucciones para trabajar en NeoFin

El repositorio tiene dos paquetes independientes. Ejecuta pnpm desde el paquete que estés modificando. Los comandos de Expo y EAS se ejecutan desde `mobile/`. Consulta el [README](README.md) para instalar dependencias, iniciar Fastify y configurar Expo.

## API y persistencia

- Organiza cada ruta y sus consultas en el módulo correspondiente de [api/src/modules/](api/src/modules/). Define entradas y respuestas con JSON Schema y usa consultas parametrizadas.
- Las rutas financieras obtienen el propietario del JWT verificado por Fastify. Usa ese propietario para todas las lecturas y escrituras, incluidas las referencias entre recursos.
- Guarda importes como centavos enteros de USD. El registro recibe una magnitud positiva y la API deriva el signo del tipo de movimiento. Conserva la clave de operación en los reintentos para evitar duplicados.
- Usa la zona horaria guardada en la cartera para agrupar movimientos por mes y quincena. Calcula saldos, gasto presupuestario y reportes a partir de los movimientos persistidos.
- Guarda los cambios de esquema en [api/migrations/](api/migrations/) y conéctalos al arranque de la API. Verifica tanto una base nueva como una base existente si el esquema cambia. Mantén el secreto JWT, los archivos de entorno y las bases locales fuera del repositorio.

## App móvil

- Antes de escribir código móvil, consulta la [documentación de Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/). Antes de modificar una pantalla, lee [DESIGN.md](DESIGN.md).
- Define rutas en `mobile/app/`. Si agregas o renombras una pestaña, revisa el layout de pestañas y [TabBar](mobile/src/components/TabBar.tsx). El botón central **+** abre el formulario de nueva transacción.
- Usa el [cliente HTTP autenticado](mobile/src/lib/api.ts) y las consultas de TanStack Query para los datos persistidos. Invalida las consultas afectadas después de guardar. Usa Zustand para filtros y selección de interfaz.
- Escribe textos visibles y etiquetas de accesibilidad en español. Usa las [funciones de formato](mobile/src/lib/format.ts) para moneda, fechas y porcentajes.

## Verificación

- Ejecuta `pnpm exec tsc --noEmit` desde cada paquete que cambie. Para cambios en la API, ejecuta también `node --import tsx --test test/sqlite.test.mjs` desde `api/`.
- Para cambios de interfaz, recorre el flujo afectado en Android o iOS y aplica las comprobaciones de [DESIGN.md](DESIGN.md). Si cambia el registro de movimientos, guarda un gasto desde **+**, reabre la app y verifica el concepto, el importe negativo y el saldo.
- Al entregar, indica qué comprobaciones ejecutaste y en qué plataforma.
