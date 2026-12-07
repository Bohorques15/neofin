import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { Alert, Keyboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, TextInput, View } from 'uniwind/components';
import { Card } from '../../src/components/Card';
import { FilterPills } from '../../src/components/FilterPills';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { SegmentedControl } from '../../src/components/SegmentedControl';
import { TransactionRow } from '../../src/components/TransactionRow';
import { HAIRLINE_BORDER, SOFT_SHADOW } from '../../src/components/tokens';
import { withAlpha } from '../../src/lib/color';
import { formatSignedUSD, formatDayLabel } from '../../src/lib/format';
import { type CategoryId, type Transaction } from '../../src/data/models';
import {
  computeTotals,
  FILTER_TABS,
  selectVisibleTransactions,
  useTransactionsStore,
  type FilterTab,
} from '../../src/store/transactions';

import { Action, FormSheet } from '../../src/components/FormSheet';
import { useCategories } from '../../src/lib/categories';

interface DayGroup {
  key: string;
  label: string;
  items: Transaction[];
}

function groupByDay(transactions: ReadonlyArray<Transaction>): DayGroup[] {
  const today = new Date();
  const groups: DayGroup[] = [];
  for (const transaction of transactions) {
    const date = new Date(transaction.occurredAt);
    const dayKey = date.toDateString();
    const existing = groups.find((group) => group.key === dayKey);
    if (existing) {
      existing.items.push(transaction);
    } else {
      groups.push({
        key: dayKey,
        label: formatDayLabel(date, today),
        items: [transaction],
      });
    }
  }
  return groups;
}

export default function TransaccionesScreen() {
  // Subscribe to primitives individually; derive the filtered list with useMemo
  // (zustand v5 forbids selectors that build fresh arrays inside the hook).
  const transactions = useTransactionsStore((state) => state.transactions);
  const filterTab = useTransactionsStore((state) => state.filterTab);
  const search = useTransactionsStore((state) => state.search);
  const categoryFilter = useTransactionsStore((state) => state.categoryFilter);
  const setFilterTab = useTransactionsStore((state) => state.setFilterTab);
  const setSearch = useTransactionsStore((state) => state.setSearch);
  const setCategoryFilter = useTransactionsStore((state) => state.setCategoryFilter);

  const { data: categories = [] } = useCategories();
  const accounts = useTransactionsStore((state) => state.accounts);
  const categoryPills = categories.map((category) => ({
    id: category.id,
    label: category.name,
    color: category.color,
  }));
  const deleteTransaction = useTransactionsStore((state) => state.deleteTransaction);
  const [deleting, setDeleting] = useState(false);
  async function remove(transaction: Transaction) {
    setDeleting(true);
    try {
      await deleteTransaction(transaction.id);
      setDetail(null);
    } catch {
      Alert.alert('No se pudo eliminar la transacción', 'Inténtalo de nuevo.');
    } finally {
      setDeleting(false);
    }
  }

  const [detail, setDetail] = useState<Transaction | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // The ref shows a live count only on the first segment ("Todas (8)");
  // counts derive in useMemo, never inside a store selector (zustand v5).
  const tabOptions = useMemo(
    () => [
      { value: FILTER_TABS.ALL, label: `Todas (${transactions.length})` },
      { value: FILTER_TABS.EXPENSES, label: 'Gastos' },
      { value: FILTER_TABS.INCOME, label: 'Ingresos' },
    ],
    [transactions.length],
  );

  const visible = useMemo(
    () => selectVisibleTransactions({ transactions, filterTab, search, categoryFilter }),
    [transactions, filterTab, search, categoryFilter],
  );
  const totals = useMemo(() => computeTotals(visible), [visible]);
  const dayGroups = useMemo(() => groupByDay(visible), [visible]);

  const headerActions = useMemo(
    () => [
      {
        id: 'search',
        icon: 'search-outline' as const,
        label: 'Buscar transacciones',
        onPress: () => setShowSearch((current) => !current),
      },
    ],
    [],
  );

  return (
    <ScreenContainer>
      <ScreenHeader
        title="Transacciones"
        actions={headerActions}
      />

      {showSearch ? (
        <Card className="mb-3 flex-row items-center gap-2 px-3 py-1">
          <Ionicons name="search-outline" size={16} color="#94A3B8" />
          <TextInput
            className="h-11 flex-1 text-[13px] text-ink"
            style={{ textAlignVertical: 'center', paddingVertical: 0, includeFontPadding: false }}
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar transacciones…"
            placeholderTextColor="#94A3B8"
            autoFocus
            accessibilityLabel="Buscar transacciones"
          />
          {search.length > 0 ? (
            <Pressable
              onPress={() => setSearch('')}
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
              className="h-6 w-6 items-center justify-center rounded-pill bg-canvas"
            >
              <Ionicons name="close" size={13} color="#64748B" />
            </Pressable>
          ) : null}
        </Card>
      ) : null}

      <SegmentedControl
        options={tabOptions}
        value={filterTab}
        onChange={(value: FilterTab) => setFilterTab(value)}
      />

      <View className="mt-3">
        <FilterPills
          options={categoryPills}
          selectedId={categoryFilter}
          onSelect={(id) => setCategoryFilter(id as CategoryId | null)}
        />
      </View>

      {/* Totals summary for the current filter */}
      <Card className="mt-3 flex-row items-center justify-between px-4 py-3">
        <Text className="text-[13px] text-ink-secondary">
          {totals.count} {totals.count === 1 ? 'movimiento' : 'movimientos'}
        </Text>
        <View className="flex-row items-center gap-1.5">
          <Text className="text-[11px] uppercase tracking-wide text-ink-muted">Neto</Text>
          <Text
            className="text-base font-bold"
            style={{ color: totals.net >= 0 ? '#10B981' : '#EF4444' }}
          >
            {formatSignedUSD(totals.net)}
          </Text>
        </View>
      </Card>

      {/* Pending tickets banner */}
      {!bannerDismissed ? (
        <Card className="mt-3 gap-3">
          <View className="flex-row items-center gap-3">
            <View
              className="h-10 w-10 items-center justify-center rounded-pill"
              style={{ backgroundColor: withAlpha('#10B981', 0.1) }}
            >
              <Ionicons name="sync-outline" size={19} color="#10B981" />
            </View>
            <View className="min-w-0 flex-1 flex-col">
              <Text className="text-[15px] font-bold text-ink" numberOfLines={1}>
                ¿Tienes tickets pendientes?
              </Text>
              <Text className="text-[13px] text-ink-secondary" numberOfLines={2}>
                Escanea comprobantes o concilia movimientos
              </Text>
            </View>
          </View>
          <View className="flex-row justify-end gap-2">
            <Pressable
              onPress={() => setBannerDismissed(true)}
              accessibilityRole="button"
              accessibilityLabel="Cancelar conciliación"
              className="rounded-input px-3.5 py-2"
              style={HAIRLINE_BORDER}
            >
              <Text className="text-xs font-semibold text-ink-secondary">Cancelar</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Conciliar movimientos"
              className="rounded-input bg-secondary px-3.5 py-2"
              style={SOFT_SHADOW}
            >
              <Text className="text-xs font-bold text-white">Conciliar</Text>
            </Pressable>
          </View>
        </Card>
      ) : null}

      {/* Grouped transaction list */}
      {dayGroups.length === 0 ? (
        <Card className="mt-4 items-center py-10">
          <Ionicons name="receipt-outline" size={28} color="#94A3B8" />
          <Text className="mt-2 text-[15px] font-semibold text-ink">Sin movimientos</Text>
          <Text className="mt-1 text-center text-[13px] text-ink-secondary">
            Ajusta los filtros o agrega una nueva transacción.
          </Text>
        </Card>
      ) : null}

      {dayGroups.map((group) => (
        <View key={group.key} className="mt-5">
          <Text className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            {group.label}
          </Text>
          <Card className="px-4 py-1">
            {group.items.map((transaction, index) => (
              <TransactionRow
                key={transaction.id}
                onPress={() => {
                  Keyboard.dismiss();
                  setDetail(transaction);
                }}
                name={transaction.name}
                subtitle={transaction.subtitle}
                amount={transaction.amount}
                timestamp={transaction.dateLabel}
                icon={categories.find((item) => item.id === transaction.categoryId)?.icon ?? transaction.icon}
                color={transaction.color}
                separator={index < group.items.length - 1}
              />
            ))}
          </Card>
        </View>
      ))}
      {detail && (
        <FormSheet title="Detalle de la transacción" onClose={() => { if (!deleting) setDetail(null); }}>
          <Text className="text-xl font-bold text-ink">{detail.name}</Text>
          <Text
            className={
              detail.amount < 0
                ? 'text-xl font-bold text-expense'
                : 'text-xl font-bold text-success'
            }
          >
            {formatSignedUSD(detail.amount)}
          </Text>
          {[
            ['Tipo', detail.kind === 'gasto' ? 'Gasto' : 'Ingreso'],
            ['Fecha y hora', new Date(detail.occurredAt).toLocaleString('es-MX')],
            [
              'Categoría',
              categories.find((item) => item.id === detail.categoryId)?.name ??
                detail.incomeCategory,
            ],
            ['Cuenta', accounts.find((item) => item.id === detail.accountId)?.name],
            ['Método', detail.subtitle],
            ['Notas', detail.notes],
          ].map(([label, value]) =>
            value ? (
              <View key={label}>
                <Text className="text-xs text-ink-secondary">{label}</Text>
                <Text className="font-medium text-ink">{value}</Text>
              </View>
            ) : null,
          )}
          {!deleting && <>
            <Action label="Editar" icon="pencil-outline" onPress={() => {
              setDetail(null);
              router.push({ pathname: '/nueva-transaccion', params: { editId: detail.id } });
            }} />
            <Action label="Eliminar" icon="trash-outline" destructive onPress={() => {
              Alert.alert('¿Eliminar transacción?', `${detail.name} · ${formatSignedUSD(detail.amount)}`, [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Eliminar', style: 'destructive', onPress: () => void remove(detail) },
              ]);
            }} />
          </>}
        </FormSheet>
      )}
    </ScreenContainer>
  );
}
