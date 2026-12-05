import type { ReactNode } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, View } from 'uniwind/components';
import { cn } from '../lib/cn';
import { TAB_BAR_CLEARANCE } from './tokens';

interface ScreenContainerProps {
  children: ReactNode;
  /** Wrap content in a vertical ScrollView (default true). */
  scroll?: boolean;
  /** Extra classes for the inner content wrapper. */
  contentClassName?: string;
  /**
   * Bottom clearance in px for the tab bar + FAB (default 88).
   * Modal screens can pass a smaller value.
   */
  clearance?: number;
}

/** Canvas background + top safe area + bottom clearance for the tab bar. */
export function ScreenContainer({
  children,
  scroll = true,
  contentClassName,
  clearance = TAB_BAR_CLEARANCE,
}: ScreenContainerProps) {
  const content = scroll ? (
    <ScrollView
      className="flex-1"
      contentContainerClassName={cn('px-5', contentClassName)}
      contentContainerStyle={{ paddingBottom: clearance }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      className={cn('flex-1 px-5', contentClassName)}
      style={{ paddingBottom: clearance }}
    >
      {children}
    </View>
  );

  return (
    <View className="flex-1 bg-canvas">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        {content}
      </SafeAreaView>
    </View>
  );
}
