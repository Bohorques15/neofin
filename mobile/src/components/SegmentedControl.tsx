import { Pressable, Text, View } from 'uniwind/components';
import { cn } from '../lib/cn';
import { HAIRLINE_BORDER } from './tokens';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: ReadonlyArray<SegmentOption<T>>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** Pill-track segmented control; active segment is bg-secondary + white text. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: SegmentedControlProps<T>) {
  return (
    <View
      className={cn('flex-row items-center rounded-pill bg-canvas p-1', className)}
      style={HAIRLINE_BORDER}
      accessibilityRole="tablist"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={option.label}
            className={cn(
              'flex-1 items-center rounded-pill px-3 py-2',
              active && 'bg-secondary',
            )}
          >
            <Text
              numberOfLines={1}
              className={cn(
                'text-xs',
                active ? 'font-semibold text-white' : 'font-medium text-ink-secondary',
              )}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
