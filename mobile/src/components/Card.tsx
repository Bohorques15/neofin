import type { ReactNode } from 'react';
import type { ViewStyle } from 'react-native';
import { View } from 'uniwind/components';
import { cn } from '../lib/cn';
import { HAIRLINE_BORDER, SOFT_SHADOW } from './tokens';

interface CardProps {
  children: ReactNode;
  className?: string;
  style?: ViewStyle;
}

/** White surface card: rounded 20px, hairline border, soft shadow. */
export function Card({ children, className, style }: CardProps) {
  return (
    <View
      className={cn('rounded-card bg-surface p-4', className)}
      style={[SOFT_SHADOW, HAIRLINE_BORDER, style]}
    >
      {children}
    </View>
  );
}
