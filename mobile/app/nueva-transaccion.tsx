import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Platform, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { randomUUID } from 'expo-crypto';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'uniwind/components';
import { Card } from '../src/components/Card';
import { IconBadge } from '../src/components/IconBadge';
import { SegmentedControl } from '../src/components/SegmentedControl';
import { HAIRLINE_BORDER, SOFT_SHADOW } from '../src/components/tokens';
import { withAlpha } from '../src/lib/color';
import { parseMoney, formatDayLabel, formatUSD, formatUSDWhole, formatTimeLabel } from '../src/lib/format';
import type { IconName } from '../src/lib/icons';
import {
  TRANSACTION_KINDS,
  type CategoryId,
  type TransactionKind,
  type Transaction,
} from '../src/data/models';
import { Action, FormSheet, Field } from '../src/components/FormSheet';
import { useCategories } from '../src/lib/categories';
import { accountBalance, PAYMENT_METHODS, useTransactionsStore, type PaymentMethod, type TransactionsState } from '../src/store/transactions';

const KIND_OPTIONS = [
  { value: TRANSACTION_KINDS.EXPENSE, label: 'Gasto' },
  { value: TRANSACTION_KINDS.INCOME, label: 'Ingreso' },
] as const;

const EXPENSE_COLOR = '#EF4444';
const INCOME_COLOR = '#10B981';
const MINT_COLOR = '#10B981';

/** Income detail chips mirrored from nueva-transaccion.html category pills. */
interface IncomeSource {
  id: string;
  label: string;
  icon: IconName;
  color: string;
}

const INCOME_SOURCES: ReadonlyArray<IncomeSource> = [
  { id: 'nomina', label: 'Nómina / Salario', icon: 'briefcase', color: '#2563EB' },
  { id: 'freelance', label: 'Clientes / Freelance', icon: 'cash-outline', color: '#10B981' },
  { id: 'rendimientos', label: 'Rendimientos', icon: 'trending-up', color: '#B541FA' },
  { id: 'transferencia', label: 'Transferencia', icon: 'swap-horizontal-outline', color: '#6366F1' },
  { id: 'reembolsos', label: 'Reembolsos', icon: 'receipt-outline', color: '#F59E0B' },
];

const CONCEPT_SUGGESTIONS: Record<TransactionKind, ReadonlyArray<string>> = {
  gasto: ['Supermercado', 'Gasolina', 'Renta Mensual', 'Suscripción'],
  ingreso: ['Nómina Empresa', 'Proyecto Freelance', 'Rendimientos CETES'],
};

/** Absolute amount presets mirrored from the nueva-transaccion.html quick chips. */
const QUICK_AMOUNT_PRESETS = [
  { id: 'preset-5000', amount: 5000 },
  { id: 'preset-12500', amount: 12500 },
  { id: 'preset-25000', amount: 25000 },
] as const;


interface MethodTile {
  id: string;
  label: string;
  icon: IconName;
}

const METHOD_TILES: ReadonlyArray<MethodTile> = [
  { id: 'efectivo', label: 'Efectivo', icon: 'cash-outline' },
  { id: 'debito', label: 'Débito', icon: 'card-outline' },
  { id: 'credito', label: 'Crédito', icon: 'card-outline' },
  { id: 'transferencia', label: 'Transferencia', icon: 'swap-horizontal' },
];

function sanitizeAmountText(raw: string): string {
  return raw.replace(',', '.').replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
}

function stringifyAmount(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

type PickerMode = 'date' | 'time';

const PICKER_MODE_OPTIONS = [
  { value: 'date' as PickerMode, label: 'Fecha' },
  { value: 'time' as PickerMode, label: 'Hora' },
];

interface DateTimeSheetProps {
  mode: PickerMode;
  /** Committed value the draft starts from each time the sheet opens. */
  initialDate: Date;
  onModeChange: (mode: PickerMode) => void;
  onCancel: () => void;
  onConfirm: (date: Date) => void;
}

/**
 * Bottom sheet with native date/time wheels (spinner display works on iOS and
 * Android). Slides up with core Animated; the draft only commits on "Listo".
 */
function DateTimeSheet({
  mode,
  initialDate,
  onModeChange,
  onCancel,
  onConfirm,
}: DateTimeSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const progress = useRef(new Animated.Value(0)).current;
  const [draft, setDraft] = useState<Date>(initialDate);
  // Mirror the draft into a ref so the close-animation callback commits the
  // latest value even if the spinner fires during the exit transition.
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: 250, useNativeDriver: true }).start();
  }, [progress]);

  const closeWith = (finish: () => void) => {
    Animated.timing(progress, { toValue: 0, duration: 200, useNativeDriver: true }).start(
      ({ finished }) => {
        if (finished) finish();
      },
    );
  };

  return (
    <Modal transparent animationType="none" onRequestClose={() => closeWith(onCancel)}>
      <View className="flex-1">
        {/* Dimmed backdrop; tap = cancel */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar selector de fecha y hora"
          onPress={() => closeWith(onCancel)}
          style={StyleSheet.absoluteFill}
        >
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: 'rgba(17, 24, 39, 0.45)', opacity: progress },
            ]}
          />
        </Pressable>

        {/* Sheet */}
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [windowHeight, 0],
                }),
              },
            ],
          }}
        >
          <View
            className="rounded-t-card bg-surface"
            style={{ paddingBottom: insets.bottom + 16 }}
          >
            {/* Drag handle */}
            <View className="mb-1 mt-2.5 items-center">
              <View className="h-1 w-10 rounded-pill bg-border" />
            </View>
            {/* Header */}
            <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
              <Text className="text-[15px] font-bold text-ink">Fecha y hora</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                onPress={() => closeWith(onCancel)}
                className="h-9 w-9 items-center justify-center rounded-pill bg-canvas"
              >
                <Ionicons name="close" size={18} color="#64748B" />
              </Pressable>
            </View>
            {/* Live mode switch */}
            <View className="px-5 pb-3">
              <SegmentedControl
                options={PICKER_MODE_OPTIONS}
                value={mode}
                onChange={onModeChange}
              />
            </View>
            {/* Native wheels */}
            <View className="items-center px-5">
              <DateTimePicker
                value={draft}
                mode={mode}
                display="spinner"
                onChange={(_event, date) => {
                  if (date) setDraft(date);
                }}
              />
            </View>
            {/* Footer */}
            <View className="flex-row gap-3 px-5 pt-4">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancelar selección de fecha y hora"
                onPress={() => closeWith(onCancel)}
                className="flex-1 items-center rounded-input bg-surface py-3"
                style={HAIRLINE_BORDER}
              >
                <Text className="text-[15px] font-semibold text-ink">Cancelar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Confirmar fecha y hora"
                onPress={() => closeWith(() => onConfirm(draftRef.current))}
                className="flex-1 items-center rounded-input bg-primary py-3"
              >
                <Text className="text-[15px] font-bold text-white">Listo</Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

function FieldLabel({ children }: { children: string }) {
  return <Text className="mb-1.5 text-[13px] font-medium text-ink-secondary">{children}</Text>;
}

export default function NuevaTransaccionScreen() {
  const { editId } = useLocalSearchParams<{ editId?: string }>();
  const store = useTransactionsStore();
  const original = store.transactions.find((item) => item.id === editId);
  if (editId && !original) {
    return <FormSheet title="Transacción no disponible" onClose={() => router.back()}>
      <Action label="Volver" onPress={() => router.back()} />
    </FormSheet>;
  }
  return <TransactionForm key={editId ?? 'new'} original={original} store={store} />;
}

function TransactionForm({ original, store }: {
  original?: Transaction;
  store: TransactionsState;
}) {
  const { accounts, transactions, addTransaction } = store;

  const { data: categories = [] } = useCategories();
  const [accountId, setAccountId] = useState(original?.accountId ?? '');
  const account = accounts.find(item => item.id === accountId) ?? accounts[0];
  const [choosingAccount, setChoosingAccount] = useState(false);
  const [notes, setNotes] = useState(original?.notes ?? '');
  const [kind, setKind] = useState<TransactionKind>(original?.kind ?? TRANSACTION_KINDS.EXPENSE);
  const [amountText, setAmountText] = useState(original ? stringifyAmount(Math.abs(original.amount)) : '');
  const [concept, setConcept] = useState(original?.name ?? '');
  const [categoryId, setCategoryId] = useState<CategoryId | null>(original?.categoryId ?? null);
  const [incomeSourceId, setIncomeSourceId] = useState(INCOME_SOURCES.find((source) => source.label === original?.incomeCategory)?.id ?? (original?.kind === 'ingreso' ? 'original' : INCOME_SOURCES[0].id));
  const [method, setMethod] = useState<PaymentMethod | null>(() => (Object.keys(PAYMENT_METHODS) as PaymentMethod[]).find((key) => PAYMENT_METHODS[key] === original?.subtitle) ?? null);
  const operationId = useRef<string | null>(null);
  const saving = useRef(false);
  const [showAmountError, setShowAmountError] = useState(false);
  const [scheduledAt, setScheduledAt] = useState<Date>(() => original ? new Date(original.occurredAt) : new Date());
  const [picker, setPicker] = useState<{ mode: PickerMode } | null>(null);

  const isExpense = kind === TRANSACTION_KINDS.EXPENSE;
  const kindColor = isExpense ? EXPENSE_COLOR : INCOME_COLOR;

  const selectedCategory = categories.find(item => item.id === categoryId);
  const saveLabel = original ? 'Guardar cambios' : isExpense ? 'Guardar gasto' : 'Guardar ingreso';
  const incomeSources = original?.incomeCategory && !INCOME_SOURCES.some((source) => source.label === original.incomeCategory)
    ? [...INCOME_SOURCES, { ...INCOME_SOURCES[0], id: 'original', label: original.incomeCategory }]
    : INCOME_SOURCES;
  const selectedSource = incomeSources.find((source) => source.id === incomeSourceId) ?? incomeSources[0];

  // Quick chips SET the amount absolutely, mirroring setAmount() in the ref.
  const applyPreset = (presetAmount: number) => {
    setAmountText(stringifyAmount(presetAmount));
    setShowAmountError(false);
  };

  const resetForm = () => {
    setAmountText('');
    setConcept('');
    setNotes('');
    setMethod(null);
    setCategoryId(null);
    setIncomeSourceId(INCOME_SOURCES[0].id);
    setShowAmountError(false);
    setScheduledAt(new Date());
  };

  const handleSave = async (goBack: boolean) => {
    if (saving.current || !account) return;
    const amount = parseMoney(amountText);
    if (!(amount > 0)) {
      setShowAmountError(true);
      return;
    }
    const others = categories.find((item) => item.name === 'Otros y ocio');
    saving.current = true;
    operationId.current ??= randomUUID();
    try {
      await addTransaction({
        operationId: operationId.current,
      name:
        concept.trim() ||
        (isExpense ? (selectedCategory?.name ?? 'Gasto sin concepto') : selectedSource.label),
      paymentMethod: method ?? (isExpense ? 'efectivo' : 'transferencia'),
      amount,
      kind,
      categoryId: isExpense ? (categoryId ?? (original ? null : others?.id ?? null)) : null,
      scheduledAt, accountId: account.id, notes, incomeCategory: isExpense ? undefined : incomeSourceId === 'original' ? original?.incomeCategory ?? undefined : selectedSource.label,
      }, original?.id);
      operationId.current = null;
    } catch {
      Alert.alert('No se pudo guardar', 'Comprueba tu conexión y vuelve a intentarlo.');
      return;
    } finally {
      saving.current = false;
    }
    if (goBack) {
      router.back();
    } else {
      resetForm();
    }
  };

  if (!account) return (
    <View className="flex-1 justify-center gap-4 bg-canvas p-6">
      <Text className="text-ink">No hay una cuenta disponible para esta transacción.</Text>
      <Action label="Volver" onPress={() => router.back()} />
    </View>
  );

  return (
    <View className="flex-1 bg-canvas">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Header */}
          <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => router.back()}
                accessibilityRole="button"
                accessibilityLabel="Volver"
                className="h-11 w-11 items-center justify-center rounded-pill bg-surface"
                style={[SOFT_SHADOW, HAIRLINE_BORDER]}
              >
                <Ionicons name="chevron-back" size={22} color="#251E54" />
              </Pressable>
              <Text className="text-xl font-bold text-ink">{original ? 'Editar transacción' : 'Nueva transacción'}</Text>
            </View>
            <View
              className="h-10 w-10 items-center justify-center rounded-pill bg-surface"
              style={HAIRLINE_BORDER}
              accessibilityLabel="Perfil de Juan"
            >
              <Ionicons name="person" size={18} color="#64748B" />
            </View>
          </View>

          <ScrollView
            className="flex-1"
            contentContainerClassName="px-5 pb-10 gap-4"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Type switcher */}
            <SegmentedControl
              options={KIND_OPTIONS}
              value={kind}
              onChange={(value: TransactionKind) => {
                setKind(value);
                setShowAmountError(false);
              }}
            />

            {/* Hero amount input */}
            <Card className="items-center py-6">
              <Text className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                {isExpense ? 'Monto a pagar' : 'Monto a recibir'}
              </Text>
              <View className="mt-2 flex-row items-baseline justify-center gap-1">
                <Text className="text-3xl font-bold" style={{ color: kindColor }}>
                  {isExpense ? '−' : '+'}$
                </Text>
                <TextInput
                  className="min-w-[120px] max-w-[200px] text-center text-3xl font-bold"
                  style={{ color: kindColor }}
                  value={amountText}
                  onChangeText={(text) => {
                    setAmountText(sanitizeAmountText(text));
                    setShowAmountError(false);
                  }}
                  keyboardType="decimal-pad"
                  maxLength={9}
                  placeholder="0.00"
                  placeholderTextColor={withAlpha(kindColor, 0.4)}
                  accessibilityLabel={isExpense ? 'Monto a pagar' : 'Monto a recibir'}
                />
              </View>
              {showAmountError ? (
                <Text className="mt-2 text-xs font-medium text-expense">
                  {`Ingresa un monto mayor a ${formatUSD(0)} con hasta dos decimales.`}
                </Text>
              ) : null}
              <View className="mt-3 flex-row items-center gap-2">
                {QUICK_AMOUNT_PRESETS.map((preset) => (
                  <Pressable
                    key={preset.id}
                    onPress={() => applyPreset(preset.amount)}
                    accessibilityRole="button"
                    accessibilityLabel={`Establecer monto en ${formatUSD(preset.amount)}`}
                    className="rounded-pill bg-canvas px-3 py-1"
                  >
                    <Text className="text-[13px] text-ink-secondary">
                      {`+${formatUSDWhole(preset.amount)}`}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Card>

            {/* Insight banner */}
            <Card
              className="flex-row items-center gap-3"
              style={{ backgroundColor: withAlpha(MINT_COLOR, 0.08) }}
            >
              <View className="h-10 w-10 items-center justify-center rounded-pill bg-surface">
                <Ionicons name="leaf" size={20} color={MINT_COLOR} />
              </View>
              <View className="min-w-0 flex-1 flex-col">
                <Text className="text-[15px] font-bold text-ink" numberOfLines={1}>
                  {isExpense ? '¡Cada dólar cuenta!' : '¡Excelente impulso financiero!'}
                </Text>
                <Text className="text-[13px] text-ink-secondary">
                  {isExpense
                    ? 'Registrar cada salida te ayuda a mantener tu presupuesto bajo control.'
                    : 'Registrar cada entrada te acerca un 32% más rápido a tu meta de inversión semestral.'}
                </Text>
              </View>
            </Card>

            {/* Concept */}
            <View>
              <FieldLabel>Concepto o fuente</FieldLabel>
              <Card className="flex-row items-center px-4 py-1">
                <TextInput
                  className="flex-1 py-3 text-[13px] text-ink"
                  style={{ textAlign: concept ? 'left' : 'center' }}
                  value={concept}
                  onChangeText={setConcept}
                  placeholder="Ej. Pago Nómina Quincenal, Proyecto UI freelance"
                  placeholderTextColor="#94A3B8"
                  accessibilityLabel="Concepto o fuente"
                />
                <Ionicons name="receipt-outline" size={18} color="#94A3B8" />
              </Card>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2 pt-2"
              >
                {CONCEPT_SUGGESTIONS[kind].map((suggestion) => (
                  <Pressable
                    key={suggestion}
                    onPress={() => setConcept(suggestion)}
                    accessibilityRole="button"
                    accessibilityLabel={`Sugerencia: ${suggestion}`}
                    className="rounded-pill bg-surface px-3 py-1.5"
                    style={HAIRLINE_BORDER}
                  >
                    <Text className="text-xs text-ink-secondary">{suggestion}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            {/* Date & time */}
            <View className="flex-row gap-3">
              <View className="flex-1 flex-col">
                <FieldLabel>Fecha</FieldLabel>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Seleccionar fecha"
                  onPress={() => setPicker({ mode: 'date' })}
                >
                  <Card className="flex-row items-center justify-between px-4 py-3">
                    <Text className="text-[13px] text-ink">{formatDayLabel(scheduledAt)}</Text>
                    <Ionicons name="calendar-outline" size={16} color="#94A3B8" />
                  </Card>
                </Pressable>
              </View>
              <View className="flex-1 flex-col">
                <FieldLabel>Hora</FieldLabel>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Seleccionar hora"
                  onPress={() => setPicker({ mode: 'time' })}
                >
                  <Card className="flex-row items-center justify-between px-4 py-3">
                    <Text className="text-[13px] text-ink">{formatTimeLabel(scheduledAt)}</Text>
                    <Ionicons name="time-outline" size={16} color="#94A3B8" />
                  </Card>
                </Pressable>
              </View>
            </View>

            {/* Category / income detail chips */}
            <View>
              <FieldLabel>
                {isExpense ? 'Categoría y detalles' : 'Categoría de ingreso'}
              </FieldLabel>
              <View className="flex-row flex-wrap gap-2">
                {isExpense
                  ? categories.map((category) => {
                      const selected = categoryId === category.id;
                      return (
                        <Pressable
                          key={category.id}
                          onPress={() => setCategoryId(selected ? null : category.id)}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          accessibilityLabel={`Categoría ${category.name}`}
                          className="flex-row items-center gap-2 rounded-input px-3 py-2"
                          style={
                            selected
                              ? {
                                  backgroundColor: withAlpha(category.color, 0.12),
                                  borderWidth: 1,
                                  borderColor: withAlpha(category.color, 0.5),
                                }
                              : { ...HAIRLINE_BORDER, backgroundColor: '#FFFFFF' }
                          }
                        >
                          <Ionicons
                            name={category.icon}
                            size={15}
                            color={selected ? category.color : '#64748B'}
                          />
                          <Text
                            className={selected ? 'text-xs font-semibold' : 'text-xs font-medium'}
                            style={{ color: selected ? category.color : '#64748B' }}
                          >
                            {category.name}
                          </Text>
                        </Pressable>
                      );
                    })
                  : incomeSources.map((source) => {
                      const selected = incomeSourceId === source.id;
                      return (
                        <Pressable
                          key={source.id}
                          onPress={() => setIncomeSourceId(source.id)}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          accessibilityLabel={`Fuente de ingreso ${source.label}`}
                          className="flex-row items-center gap-2 rounded-input px-3 py-2"
                          style={
                            selected
                              ? {
                                  backgroundColor: withAlpha(source.color, 0.12),
                                  borderWidth: 1,
                                  borderColor: withAlpha(source.color, 0.5),
                                }
                              : { ...HAIRLINE_BORDER, backgroundColor: '#FFFFFF' }
                          }
                        >
                          <Ionicons
                            name={source.icon}
                            size={15}
                            color={selected ? source.color : '#64748B'}
                          />
                          <Text
                            className={selected ? 'text-xs font-semibold' : 'text-xs font-medium'}
                            style={{ color: selected ? source.color : '#64748B' }}
                          >
                            {source.label}
                          </Text>
                        </Pressable>
                      );
                    })}
              </View>
            </View>

            {/* Destination account */}
            <View>
              <FieldLabel>{isExpense ? 'Cuenta de origen' : 'Cuenta de destino'}</FieldLabel>
              <Pressable
                accessibilityRole="button"
                onPress={() => setChoosingAccount(true)}
                accessibilityLabel={`Seleccionar cuenta, ${account.name}`}
              >
                <Card className="flex-row items-center justify-between">
                  <View className="min-w-0 flex-row items-center gap-3">
                    <IconBadge icon="wallet" color="#2563EB" />
                    <View className="min-w-0 flex-col">
                      <Text className="text-[15px] font-semibold text-ink" numberOfLines={1}>
                        {account.name}
                      </Text>
                      <Text className="text-[13px] text-ink-secondary" numberOfLines={1}>
                        {`Saldo actual: ${formatUSD(accountBalance(account, transactions))}`}
                      </Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
                </Card>
              </Pressable>
            </View>

            {/* Notes & attachments (method tiles) */}
            <View>
              <FieldLabel>Método de pago</FieldLabel>
              <View className="flex-row gap-2">
                {METHOD_TILES.map((tile) => {
                  const selected = method === tile.id;
                  return (
                    <Pressable
                      key={tile.id}
                      onPress={() => setMethod(selected ? null : tile.id as PaymentMethod)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={tile.label}
                      className="flex-1 flex-col items-center gap-1 rounded-input py-2.5"
                      style={
                        selected
                          ? { ...HAIRLINE_BORDER, backgroundColor: '#FFFFFF' }
                          : { backgroundColor: '#F0F4F9' }
                      }
                    >
                      <Ionicons
                        name={tile.icon}
                        size={20}
                        color={selected ? '#2563EB' : '#94A3B8'}
                      />
                      <Text
                        className={
                          selected ? 'text-[11px] font-semibold' : 'text-[11px] font-medium'
                        }
                        style={{ color: selected ? '#251E54' : '#64748B' }}
                      >
                        {tile.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Field label="Notas" value={notes} onChange={setNotes} />
            {choosingAccount && <FormSheet title="Seleccionar cuenta" onClose={() => setChoosingAccount(false)}>
              {accounts.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: item.id === accountId }} className="rounded-input bg-canvas p-3" onPress={() => { setAccountId(item.id); setChoosingAccount(false); }}>
                <Text className="font-semibold text-ink">{item.name}</Text><Text className="text-ink-secondary">{formatUSD(accountBalance(item, transactions))}</Text>
              </Pressable>)}
            </FormSheet>}
            {/* Actions */}
            <View className="mt-2 flex-col gap-2">
              <Pressable
                onPress={() => handleSave(true)}
                accessibilityRole="button"
                accessibilityLabel={saveLabel}
                className="flex-row items-center justify-center gap-2 rounded-input bg-primary py-3.5"
              >
                <Ionicons name="checkmark-circle" size={19} color="#78ECC9" />
                <Text className="text-[15px] font-bold text-white">
                  {saveLabel}
                </Text>
              </Pressable>
              {!original && <Pressable
                onPress={() => handleSave(false)}
                accessibilityRole="button"
                accessibilityLabel="Guardar y agregar otro"
                className="flex-row items-center justify-center gap-2 rounded-input bg-surface py-3"
                style={HAIRLINE_BORDER}
              >
                <Ionicons name="add-circle-outline" size={17} color="#64748B" />
                <Text className="text-[15px] font-semibold text-ink">
                  Guardar y agregar otro
                </Text>
              </Pressable>}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Date/time bottom sheet */}
      {picker ? (
        <DateTimeSheet
          mode={picker.mode}
          initialDate={scheduledAt}
          onModeChange={(mode) => setPicker({ mode })}
          onCancel={() => setPicker(null)}
          onConfirm={(date) => {
            setScheduledAt(date);
            setPicker(null);
          }}
        />
      ) : null}
    </View>
  );
}
