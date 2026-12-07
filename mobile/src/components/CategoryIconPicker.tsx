import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'uniwind/components';
import type { IconName } from '../lib/icons';

const OPTIONS = [
  ['pricetag', 'General'],
  ['home', 'Vivienda'],
  ['cart', 'Compras'],
  ['car', 'Transporte'],
  ['musical-notes', 'Entretenimiento'],
  ['medkit', 'Salud'],
  ['flash', 'Servicios'],
  ['grid', 'Otros'],
  ['airplane', 'Viajes'],
  ['restaurant', 'Comida'],
  ['cafe', 'Café'],
  ['basket', 'Supermercado'],
  ['shirt', 'Ropa'],
  ['school', 'Educación'],
  ['book', 'Libros'],
  ['fitness', 'Ejercicio'],
  ['paw', 'Mascotas'],
  ['gift', 'Regalos'],
  ['phone-portrait', 'Telefonía'],
  ['wifi', 'Internet'],
  ['bus', 'Transporte público'],
  ['construct', 'Mantenimiento'],
  ['card', 'Tarjetas'],
  ['wallet', 'Ahorro'],
  ['trending-up', 'Inversiones'],
  ['heart', 'Donaciones'],
] as const satisfies readonly (readonly [IconName, string])[];

export function CategoryIconPicker({ value, onChange }: {
  value: IconName;
  onChange: (icon: IconName) => void;
}) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-ink">Icono</Text>
      <View className="flex-row flex-wrap gap-2">
        {OPTIONS.map(([icon, label]) => {
          const selected = icon === value;
          return (
            <Pressable
              key={icon}
              accessibilityRole="button"
              accessibilityLabel={`Icono: ${label}`}
              accessibilityState={{ selected }}
              onPress={() => onChange(icon)}
              className={selected
                ? 'min-h-11 flex-row items-center gap-2 rounded-pill bg-primary px-3'
                : 'min-h-11 flex-row items-center gap-2 rounded-pill bg-canvas px-3'}
            >
              <Ionicons name={icon} size={17} color={selected ? '#FFFFFF' : '#251E54'} />
              <Text className={selected ? 'text-xs font-semibold text-white' : 'text-xs text-ink'}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
