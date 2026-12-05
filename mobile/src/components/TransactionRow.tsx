import { Pressable, Text, View } from 'uniwind/components';
import { cn } from '../lib/cn';
import { formatSignedUSD } from '../lib/format';
import type { IconName } from '../lib/icons';
import { IconBadge } from './IconBadge';
import { HAIRLINE_BOTTOM } from './tokens';

interface TransactionRowProps {
  name: string;
  /** Payment-method subtitle. */
  subtitle: string;
  /** Signed amount; rendered "+$2,200.00" / "-$85.40". */
  amount: number;
  /** Preformatted timestamp, e.g. "18 May · 14:32". */
  timestamp: string;
  icon: IconName;
  color: string;
  /** Hairline separator under the row. */
  separator?: boolean;
  onPress?: () => void;
}

/** Transaction list row: icon badge + name/subtitle + signed amount + timestamp. */
export function TransactionRow({
  name,
  subtitle,
  amount,
  timestamp,
  icon,
  color,
  separator = false,
  onPress,
}: TransactionRowProps) {
  const positive = amount >= 0;
  return (
    <Pressable
      onPress={onPress}
      disabled={onPress === undefined}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${formatSignedUSD(amount)}, ${timestamp}`}
      className="flex-row items-center justify-between py-3"
      style={separator ? HAIRLINE_BOTTOM : undefined}
    >
      <View className="min-w-0 flex-1 flex-row items-center gap-3 pr-3">
        <IconBadge icon={icon} color={color} />
        <View className="min-w-0 flex-col">
          <Text className="text-[15px] font-semibold text-ink" numberOfLines={1}>
            {name}
          </Text>
          <Text className="mt-0.5 text-[13px] text-ink-secondary" numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      </View>
      <View className="flex-col items-end">
        <Text className={cn('text-base font-bold', positive ? 'text-success' : 'text-expense')}>
          {formatSignedUSD(amount)}
        </Text>
        <Text className="mt-0.5 text-[11px] text-ink-muted">{timestamp}</Text>
      </View>
    </Pressable>
  );
}
