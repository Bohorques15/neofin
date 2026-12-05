import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

/** Union of all valid Ionicons glyph names. */
export type IconName = ComponentProps<typeof Ionicons>['name'];
