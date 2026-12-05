// Shared runtime style constants for values className cannot express
// (hairline widths, rgba borders, elevation shadows).
import { StyleSheet } from 'react-native';
import type { ViewStyle } from 'react-native';

/** NeoFin Minimal card shadow: #251E54 @ 4%, radius 20. */
export const SOFT_SHADOW: ViewStyle = {
  shadowColor: '#251E54',
  shadowOpacity: 0.04,
  shadowRadius: 20,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

/** Hairline border #E2E8F0 at 60% opacity. */
export const HAIRLINE_BORDER: ViewStyle = {
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: 'rgba(226, 232, 240, 0.6)',
};

/** Hairline bottom separator for list rows. */
export const HAIRLINE_BOTTOM: ViewStyle = {
  borderBottomWidth: StyleSheet.hairlineWidth,
  borderBottomColor: 'rgba(226, 232, 240, 0.6)',
};

/** Elevated FAB shadow: rgba(37, 99, 235, 0.35). */
export const FAB_SHADOW: ViewStyle = {
  shadowColor: '#2563EB',
  shadowOpacity: 0.35,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 8 },
  elevation: 8,
};

/** Bottom clearance reserved for the frosted tab bar + overlapping FAB. */
export const TAB_BAR_CLEARANCE = 88;
