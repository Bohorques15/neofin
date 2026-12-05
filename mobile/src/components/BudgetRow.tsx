import { Text, View } from 'uniwind/components';
import { withAlpha } from '../lib/color';
import { formatUSD, formatPercent } from '../lib/format';

interface BudgetRowProps {
  label: string;
  /** Usage percentage, 0-100. */
  percent: number;
  spent: number;
  limit: number;
  /** Category accent color (hex). */
  color: string;
  subtitle?: string;
}

/** Budget category row: label + percent badge + 6px progress track + spent/limit. */
export function BudgetRow({ label, percent, spent, limit, color, subtitle }: BudgetRowProps) {
  const clampedPercent = Math.min(Math.max(percent, 0), 100);
  return (
    <View className="flex-col gap-2 py-1">
      <View className="flex-row items-center justify-between">
        <View className="flex-1 flex-col pr-2">
          <Text className="text-[15px] font-semibold text-ink" numberOfLines={1}>
            {label}
          </Text>
          {subtitle ? (
            <Text className="text-[13px] text-ink-secondary" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View
          className="rounded-pill px-2.5 py-1"
          style={{ backgroundColor: withAlpha(color, 0.1) }}
        >
          <Text className="text-xs font-bold" style={{ color }}>
            {formatPercent(percent)}
          </Text>
        </View>
      </View>
      <View className="h-1.5 overflow-hidden rounded-pill bg-canvas">
        <View
          className="h-full rounded-pill"
          style={{ width: `${clampedPercent}%`, backgroundColor: color }}
        />
      </View>
      <View className="flex-row items-center justify-between">
        <Text className="text-[13px] font-bold text-ink">{formatUSD(spent)}</Text>
        <Text className="text-[13px] text-ink-muted">de {formatUSD(limit)}</Text>
      </View>
    </View>
  );
}
