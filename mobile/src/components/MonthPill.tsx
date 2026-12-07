import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text } from 'uniwind/components';
import { HAIRLINE_BORDER, SOFT_SHADOW } from './tokens';

interface MonthPillProps {
  label: string;
  onPress?: () => void;
}

/** Period selector pill, e.g. "Mayo 2026". */
export function MonthPill({ label, onPress }: MonthPillProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={onPress === undefined}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`Periodo: ${label}`}
      className="flex-row items-center gap-1.5 rounded-pill bg-surface px-3 py-2"
      style={[SOFT_SHADOW, HAIRLINE_BORDER]}
    >
      <Ionicons name="calendar-outline" size={14} color="#2563EB" />
      <Text className="shrink text-xs font-semibold text-ink">{label}</Text>
      {onPress && <Ionicons name="chevron-down" size={12} color="#94A3B8" />}
    </Pressable>
  );
}
