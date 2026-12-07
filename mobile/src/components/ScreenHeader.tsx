import type { ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'uniwind/components';
import type { IconName } from '../lib/icons';
import { MonthPill } from './MonthPill';
import { HAIRLINE_BORDER, SOFT_SHADOW } from './tokens';

export interface ScreenHeaderAction {
  id: string;
  icon: IconName;
  /** Accessibility label (Spanish). */
  label: string;
  onPress: () => void;
}

interface ScreenHeaderProps {
  /** Headline-lg title (24px). */
  title: string;
  subtitle?: string;
  /** When set, renders a MonthPill on the right side. */
  monthLabel?: string;
  monthBelow?: boolean;
  /** Custom node rendered on the right side, before the icon actions. */
  right?: ReactNode;
  actions?: ReadonlyArray<ScreenHeaderAction>;
}

/** Screen header: headline-lg title + optional month pill + icon buttons. */
export function ScreenHeader({ title, subtitle, monthLabel, monthBelow, right, actions }: ScreenHeaderProps) {
  return (
    <View className="gap-2 pb-4 pt-3">
      <View className="flex-row items-center justify-between">
        <View className="min-w-0 flex-1 flex-col pr-3">
          <Text className="text-2xl font-bold text-ink" numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text className="mt-0.5 text-[13px] text-ink-secondary" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View className="flex-row items-center gap-2">
          {monthLabel && !monthBelow ? <MonthPill label={monthLabel} /> : null}
          {right}
          {actions?.map((action) => (
            <Pressable
              key={action.id}
              onPress={action.onPress}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              className="h-10 w-10 items-center justify-center rounded-pill bg-surface"
              style={[SOFT_SHADOW, HAIRLINE_BORDER]}
            >
              <Ionicons name={action.icon} size={19} color="#64748B" />
            </Pressable>
          ))}
        </View>
      </View>
      {monthBelow && monthLabel && <View className="self-start"><MonthPill label={monthLabel} /></View>}
    </View>
  );
}
