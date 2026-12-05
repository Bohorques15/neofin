import { Ionicons } from '@expo/vector-icons';
import { View } from 'uniwind/components';
import { withAlpha } from '../lib/color';
import type { IconName } from '../lib/icons';

interface IconBadgeProps {
  icon: IconName;
  /** Category accent color (hex). */
  color: string;
  /** Badge edge size in px (default 40). */
  size?: number;
}

/** 40px rounded-input badge, background tinted at 10% of the accent color. */
export function IconBadge({ icon, color, size = 40 }: IconBadgeProps) {
  return (
    <View
      className="items-center justify-center rounded-input"
      style={{ width: size, height: size, backgroundColor: withAlpha(color, 0.1) }}
    >
      <Ionicons name={icon} size={Math.round(size * 0.5)} color={color} />
    </View>
  );
}
