import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'uniwind/components';
import { withAlpha } from '../lib/color';
import type { IconName } from '../lib/icons';
import { HAIRLINE_BORDER, SOFT_SHADOW } from './tokens';

interface KpiTileProps {
  label: string;
  /** Pre-formatted value, e.g. "$2,850" or "49%". */
  value: string;
  /** Accent color for icon tint and value text (hex). */
  color: string;
  icon?: IconName;
  /** Delta caption, e.g. "12% vs Abr". */
  deltaLabel?: string;
  deltaDirection?: 'up' | 'down';
  deltaColor?: string;
  onPress?: () => void;
}

const DEFAULT_DELTA_COLOR = '#10B981';

/** Compact KPI card mirroring the resumen scroller tiles. */
export function KpiTile({
  label,
  value,
  color,
  icon,
  deltaLabel,
  deltaDirection = 'up',
  deltaColor = DEFAULT_DELTA_COLOR,
  onPress,
}: KpiTileProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={onPress === undefined}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      className="w-[104px] flex-col items-center rounded-card bg-surface p-3"
      style={[SOFT_SHADOW, HAIRLINE_BORDER]}
    >
      <Text className="text-xs font-medium text-ink-secondary" numberOfLines={1}>
        {label}
      </Text>
      {icon ? (
        <View
          className="my-2.5 h-10 w-10 items-center justify-center rounded-pill"
          style={{ backgroundColor: withAlpha(color, 0.1) }}
        >
          <Ionicons name={icon} size={20} color={color} />
        </View>
      ) : null}
      <Text className="text-base font-bold" style={{ color }} numberOfLines={1}>
        {value}
      </Text>
      {deltaLabel ? (
        <View className="mt-1 flex-row items-center gap-0.5">
          <Ionicons
            name={deltaDirection === 'up' ? 'arrow-up' : 'arrow-down'}
            size={11}
            color={deltaColor}
          />
          <Text className="text-[10px] font-semibold" style={{ color: deltaColor }}>
            {deltaLabel}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
