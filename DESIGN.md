# Diseñar para NeoFin

## Elegir una referencia

Parte de la tarea del usuario. Para mostrar una lista con búsqueda, abre la pantalla de Transacciones y compárala con su referencia HTML. Para comparar categorías o periodos, usa la vista correspondiente de Presupuestos. El HTML muestra la composición prevista y la ruta implementada muestra cómo integrarla con la navegación, el estado y los componentes móviles. [Pantallas de pestaña](mobile/app/%28tabs%29/) · [Referencias visuales](mobile/design-reference/)

Antes de escribir código, consulta la documentación de la versión de Expo que usa el proyecto. [Instrucciones del repositorio](AGENTS.md) · [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/)

## Componer una pantalla de pestaña

Usa `ScreenContainer` para aplicar el fondo, respetar el área segura superior y mantener el contenido a distancia de la barra inferior y del botón **+**. Por defecto incorpora desplazamiento vertical, márgenes internos horizontales y 88 unidades de espacio inferior. Si una lista administra su propio desplazamiento, usa `scroll={false}`. Coloca `ScreenHeader` al inicio y añade `subtitle`, `monthLabel` o acciones según lo que el usuario deba entender o hacer. [Contenedor](mobile/src/components/ScreenContainer.tsx) · [Cabecera](mobile/src/components/ScreenHeader.tsx)

Este ejemplo muestra un total con los componentes existentes. Las importaciones son relativas a una pantalla en `mobile/app/(tabs)/`. La pantalla que conoce los datos proporciona el saldo.

```tsx
import { Text } from 'uniwind/components';
import { Card } from '../../src/components/Card';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { formatUSD } from '../../src/lib/format';

export function VistaSaldo({ saldo }: { saldo: number }) {
  return (
    <ScreenContainer>
      <ScreenHeader title="Saldo" />
      <Card>
        <Text className="font-medium text-ink-secondary">Saldo disponible</Text>
        <Text className="text-2xl font-bold text-ink">{formatUSD(saldo)}</Text>
      </Card>
    </ScreenContainer>
  );
}
```

## Elegir estilos y componentes

- Usa las clases semánticas de Uniwind. Combina `bg-canvas` con `bg-surface` para las tarjetas, `text-ink` para el contenido principal y `text-ink-secondary` para detalles. Usa los pesos de Plus Jakarta Sans y los radios `rounded-card`, `rounded-input` y `rounded-pill` definidos en el tema. Para sombras, bordes finos y espacio de navegación, reutiliza las constantes nativas. [Tema](mobile/global.css) · [Constantes de estilo](mobile/src/components/tokens.ts)
- Usa `Card` para agrupar una sola unidad de información, `TransactionRow` para un movimiento y `BudgetRow` para el avance de una categoría. Elige `FilterPills` para filtrar una colección y `SegmentedControl` para alternar vistas o modos. Para evolución, comparación o distribución, revisa los gráficos de líneas, barras o dona. [Componentes](mobile/src/components/) · [Gráficos](mobile/src/components/charts/)
- Mantén una composición específica junto a la pantalla. Extrae un componente cuando varias vistas necesiten la misma estructura o interacción. Pasa datos y acciones mediante propiedades tipadas para que la pieza se pueda usar con distintas fuentes de datos.
- Usa `formatUSD` para saldos y `formatSignedUSD` para movimientos. Así se conservan el signo y el formato es-MX. Para propiedades que reciben un icono de Ionicons, usa `IconName`. [Formatos](mobile/src/lib/format.ts) · [Iconos](mobile/src/lib/icons.ts)

## Formularios modales

Sigue el patrón de **Nueva transacción**. Mantén la cabecera y la acción de volver fuera del desplazamiento. Dentro del área segura superior, el formulario usa `KeyboardAvoidingView` con `padding` en iOS y un único desplazamiento vertical con `keyboardShouldPersistTaps="handled"`, para que los controles respondan con el teclado abierto. El contenido termina con `pb-10` porque el modal queda fuera de la barra de pestañas. El selector inferior de fecha y hora reserva además el área segura inferior. [Formulario de referencia](mobile/app/nueva-transaccion.tsx)

## Revisar en el dispositivo

- Prueba un importe de varios millones y un concepto largo en una pantalla estrecha. Comprueba que se lean el signo, los decimales y el importe completo.
- Recorre los controles con VoiceOver o TalkBack. Cada botón de solo icono debe anunciar su acción en español y su rol.
- Aplica una búsqueda sin coincidencias. Comprueba que el mensaje explique el resultado y que se pueda volver a la lista completa.
- Desplázate hasta el último elemento y comprueba que se pueda leer y pulsar por encima de la barra y del botón **+**. En un formulario, repite la prueba con el teclado abierto y verifica que el botón de guardar siga al alcance.
