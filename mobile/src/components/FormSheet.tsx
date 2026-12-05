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
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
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
    </Modal>
  );
}

export function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="items-center rounded-input bg-primary px-4 py-3"
    >
      <Text className="font-bold text-white">{label}</Text>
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
