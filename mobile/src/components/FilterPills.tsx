import { Pressable, ScrollView, Text } from 'uniwind/components';
import { cn } from '../lib/cn';
import { HAIRLINE_BORDER } from './tokens';

export interface FilterPillOption {
  id: string;
  label: string;
  /** Optional accent color for the selected state (e.g. category color). */
  color?: string;
}

interface FilterPillsProps {
  options: ReadonlyArray<FilterPillOption>;
  selectedId: string | null;
  /** Tapping the selected pill clears the filter (calls with null). */
  onSelect: (id: string | null) => void;
  contentClassName?: string;
}

/** Horizontally scrollable filter pills. */
export function FilterPills({ options, selectedId, onSelect, contentClassName }: FilterPillsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName={cn('gap-2', contentClassName)}
    >
      {options.map((option) => {
        const selected = option.id === selectedId;
        return (
          <Pressable
            key={option.id}
            onPress={() => onSelect(selected ? null : option.id)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            className={cn(
              'rounded-pill px-3 py-1.5',
              selected ? '' : 'bg-surface',
            )}
            style={
              selected
                ? { backgroundColor: option.color ?? '#2563EB' }
                : HAIRLINE_BORDER
            }
          >
            <Text
              numberOfLines={1}
              className={cn(
                'text-xs',
                selected ? 'font-semibold text-white' : 'font-medium text-ink-secondary',
              )}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
