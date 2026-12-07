import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, Text, View } from 'uniwind/components';
import { cn } from '../lib/cn';
import type { IconName } from '../lib/icons';
import { FAB_SHADOW } from './tokens';

const BAR_HEIGHT = 64;
const FAB_SIZE = 56;
const CENTER_SLOT_WIDTH = 72;

const ACTIVE_COLOR = '#2563EB';
const INACTIVE_COLOR = '#94A3B8';

const TAB_ICONS: Record<string, IconName> = {
  index: 'home',
  transacciones: 'receipt',
  presupuestos: 'pie-chart',
  reportes: 'bar-chart',
};

const FALLBACK_ICON: IconName = 'ellipse';

/** Index in state.routes after which the FAB slot is inserted (5-slot layout). */
const FAB_AFTER_ROUTE_INDEX = 1;

interface TabSlotProps {
  label: string;
  icon: IconName;
  focused: boolean;
  onPress: () => void;
}

function TabSlot({ label, icon, focused, onPress }: TabSlotProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      className="flex-1 flex-col items-center justify-center gap-1"
      style={{ height: BAR_HEIGHT }}
    >
      <Ionicons name={icon} size={22} color={focused ? ACTIVE_COLOR : INACTIVE_COLOR} />
      <Text
        numberOfLines={1}
        className={cn(
          'text-[10px]',
          focused ? 'font-semibold text-secondary' : 'font-medium text-ink-muted',
        )}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Frosted 5-slot bottom bar: Resumen · Transacciones · FAB(+) · Presupuestos · Reportes.
 * The FAB overlaps the bar top edge and opens the nueva-transaccion modal.
 *
 * Layout note: the four tab slots are flex-1 siblings of a fixed-width center
 * spacer, so the spacer center (and the absolutely centered FAB) lands exactly
 * on the row midpoint.
 */
export function TabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const slots: ReactNode[] = [];

  state.routes.forEach((route, index) => {
    const label = descriptors[route.key]?.options?.title ?? route.name;
    const focused = state.index === index;

    slots.push(
      <TabSlot
        key={route.key}
        label={label}
        icon={TAB_ICONS[route.name] ?? FALLBACK_ICON}
        focused={focused}
        onPress={() => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        }}
      />,
    );

    if (index === FAB_AFTER_ROUTE_INDEX) {
      slots.push(<View key="fab-slot" style={{ width: CENTER_SLOT_WIDTH }} />);
    }
  });

  return (
    <View pointerEvents="box-none" style={styles.wrapper}>
      {/* FAB, centered on the bar top edge */}
      <View pointerEvents="box-none" style={styles.fabRow}>
        <Pressable
          onPress={() => router.push('/iniciar-transaccion')}
          accessibilityRole="button"
          accessibilityLabel="Nueva transacción"
          className="items-center justify-center rounded-pill bg-secondary"
          style={[styles.fab, FAB_SHADOW]}
        >
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </Pressable>
      </View>

      <BlurView
        intensity={16}
        tint="light"
        style={[styles.bar, { height: BAR_HEIGHT + insets.bottom }]}
      >
        <View className="flex-row items-stretch" style={{ height: BAR_HEIGHT }}>
          {slots}
        </View>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  fabRow: {
    position: 'absolute',
    top: -FAB_SIZE / 2,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
  },
  bar: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(226, 232, 240, 0.8)',
    overflow: 'hidden',
  },
});
