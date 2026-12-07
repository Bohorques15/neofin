import { Ionicons } from '@expo/vector-icons';
import type { IconName } from '../lib/icons';
import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'uniwind/components';

export function FormSheet({
  title,
  onClose,
  children,
  inline = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  inline?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const content = (
    <KeyboardAvoidingView
      className="flex-1 justify-end bg-black/40"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Pressable
        accessible={false}
        style={{ position: 'absolute', inset: 0 }}
        onPress={onClose}
      />
      <View
        accessibilityViewIsModal
        className="max-h-[88%] rounded-t-card bg-surface px-5 pt-5"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <View className="mb-3 flex-row items-center justify-between">
          <Text accessibilityRole="header" className="flex-1 text-lg font-bold text-ink">
            {title}
          </Text>
          <Pressable accessibilityRole="button" onPress={onClose} className="p-3">
            <Text className="font-semibold text-primary">Cerrar</Text>
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
  return inline ? content : (
    <Modal transparent animationType="slide" onRequestClose={onClose}>{content}</Modal>
  );
}

export function Action({ label, onPress, icon, secondary, destructive }: {
  label: string; onPress: () => void; icon?: IconName; secondary?: boolean; destructive?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`flex-row items-center justify-center gap-2 rounded-input px-4 py-3 ${secondary || destructive ? 'bg-canvas' : 'bg-primary'}`}
    >
      {icon && <Ionicons name={icon} size={19} color={destructive ? '#DC2626' : secondary ? '#64748B' : '#FFF'} />}
      <Text className={`font-bold ${destructive ? 'text-expense' : secondary ? 'text-ink' : 'text-white'}`}>{label}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChange,
  numeric = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  numeric?: boolean;
}) {
  return (
    <View className="gap-1">
      <Text className="text-sm font-semibold text-ink">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        className="rounded-input bg-canvas px-3 py-3 text-ink"
      />
    </View>
  );
}
