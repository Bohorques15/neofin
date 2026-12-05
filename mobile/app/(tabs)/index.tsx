import { useSelectedBudget, useBudgetsStore } from '../../src/store/budgets';
import { useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'uniwind/components';
import { Card } from '../../src/components/Card';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { TransactionRow } from '../../src/components/TransactionRow';
import { DonutChart } from '../../src/components/charts/DonutChart';
import { HAIRLINE_BORDER, HAIRLINE_BOTTOM } from '../../src/components/tokens';
import { withAlpha } from '../../src/lib/color';
import { formatUSD, formatSignedUSD } from '../../src/lib/format';
import type { IconName } from '../../src/lib/icons';
import {
  CURRENT_PERIOD_LABEL,
  TRANSACTION_KINDS,
  type Transaction,
} from '../../src/data/mock';
import { computeTotals, useTransactionsStore } from '../../src/store/transactions';

interface QuickAction {
  id: string;
  label: string;
  icon: IconName;
  color: string;
  href: '/nueva-transaccion' | '/transacciones' | '/presupuestos' | '/reportes';
}

const QUICK_ACTIONS: ReadonlyArray<QuickAction> = [
  { id: 'quick-new', label: 'Nuevo', icon: 'add', color: '#2563EB', href: '/nueva-transaccion' },
  { id: 'quick-transactions', label: 'Movimientos', icon: 'receipt-outline', color: '#F59E0B', href: '/transacciones' },
  { id: 'quick-budgets', label: 'Presupuestos', icon: 'pie-chart-outline', color: '#B541FA', href: '/presupuestos' },
  { id: 'quick-reports', label: 'Reportes', icon: 'bar-chart-outline', color: '#10B981', href: '/reportes' },
];

const RECENT_PREVIEW_COUNT = 5;

export default function ResumenScreen() {
  const transactions = useTransactionsStore((state) => state.transactions);

  const totals = useMemo(() => computeTotals(transactions), [transactions]);
  const recentExpenses = useMemo(
    () =>
      transactions
        .filter((transaction) => transaction.kind === TRANSACTION_KINDS.EXPENSE)
        .slice(0, RECENT_PREVIEW_COUNT),
    [transactions],
  );
  const expenseCount = useMemo(
    () => transactions.filter((t) => t.kind === TRANSACTION_KINDS.EXPENSE).length,
    [transactions],
  );
  const incomeCount = totals.count - expenseCount;
  const summary = useSelectedBudget();
  const categories = useBudgetsStore(state => state.categories);
  const topBudgets = [...summary.budgets].sort((a, b) => b.spent - a.spent).slice(0, 3);

  return (
    <ScreenContainer>
      <ScreenHeader
        title="¡Hola, Juan! 👋"
        subtitle="Aquí tienes un resumen de tus finanzas"
        monthLabel={CURRENT_PERIOD_LABEL}
      />

      <View className="mb-3 flex-row flex-wrap gap-2">
        {([
          { label: 'Ver cuentas', href: '/cuentas' },
          { label: 'Ver categorías', href: '/categorias' },
        ] as const).map(({ label, href }) => (
          <Pressable
            key={href}
            accessibilityRole="button"
            onPress={() => router.push(href)}
            className="min-h-11 justify-center rounded-pill bg-surface px-4 py-3"
          >
            <Text className="font-bold text-primary">{label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Hero: net cash flow (live totals from the store) */}
      <LinearGradient
        colors={['#251E54', '#B541FA']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 20, overflow: 'hidden' }}
      >
        <View className="flex-col gap-4 p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              <Ionicons name="wallet-outline" size={16} color="#78ECC9" />
              <Text className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
                Flujo Neto del Mes
              </Text>
            </View>
            <View className="rounded-pill bg-white/15 px-2.5 py-1">
              <Text className="text-[10px] font-medium text-white">Actualizado hoy</Text>
            </View>
          </View>

          <View className="flex-col">
            <View className="flex-row items-baseline gap-1.5">
              <Text className="text-3xl font-bold text-white">
                {formatSignedUSD(totals.net)}
              </Text>

            </View>
            <Text className="mt-0.5 text-[13px] text-white/70">
              {totals.net >= 0
                ? 'Superávit positivo +48.2% vs mes anterior'
                : 'Déficit vs mes anterior'}
            </Text>
          </View>

          <View className="flex-row gap-2">
            <View className="flex-1 flex-col rounded-input bg-white/10 p-2.5">
              <View className="mb-1 flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-pill bg-expense" />
                <Text className="text-[11px] text-white/80">Total Egresos</Text>
              </View>
              <Text className="text-[15px] font-bold text-white">
                {formatSignedUSD(-totals.expense)}
              </Text>
              <Text className="mt-0.5 text-[10px] text-white/60">
                {expenseCount} transacciones
              </Text>
            </View>
            <View className="flex-1 flex-col rounded-input bg-white/10 p-2.5">
              <View className="mb-1 flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-pill bg-tertiary" />
                <Text className="text-[11px] text-white/80">Total Ingresos</Text>
              </View>
              <Text className="text-[15px] font-bold text-white">
                {formatSignedUSD(totals.income)}
              </Text>
              <Text className="mt-0.5 text-[10px] text-white/60">{incomeCount} depósitos</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* Quick access */}
      <Card className="mt-4 flex-row items-center justify-between px-3">
        {QUICK_ACTIONS.map((action) => (
          <Pressable
            key={action.id}
            onPress={() => router.push(action.href)}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            className="flex-col items-center gap-1.5 px-1 py-1"
          >
            <View
              className="h-11 w-11 items-center justify-center rounded-pill"
              style={{ backgroundColor: withAlpha(action.color, 0.1) }}
            >
              <Ionicons name={action.icon} size={20} color={action.color} />
            </View>
            <Text className="text-[11px] font-medium text-ink-secondary">{action.label}</Text>
          </Pressable>
        ))}
      </Card>

      {/* Recent expenses preview */}
      <View className="mt-6 mb-3 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Text className="text-[15px] font-bold text-ink">Resumen de gastos</Text>
          <View className="rounded-pill bg-canvas px-2 py-0.5">
            <Text className="text-[10px] text-ink-secondary">
              {RECENT_PREVIEW_COUNT} recientes
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => router.push('/transacciones')}
          accessibilityRole="link"
          accessibilityLabel="Ver todas las transacciones"
          className="flex-row items-center gap-0.5"
        >
          <Text className="text-xs font-semibold text-secondary">Ver todas</Text>
          <Ionicons name="arrow-forward" size={12} color="#2563EB" />
        </Pressable>
      </View>
      <Card className="px-4 py-1">
        {recentExpenses.map((transaction: Transaction, index) => (
          <TransactionRow
            key={transaction.id}
            name={transaction.name}
            subtitle={transaction.subtitle}
            amount={transaction.amount}
            timestamp={transaction.dateLabel}
            icon={categories.find((item) => item.id === transaction.categoryId)?.icon ?? transaction.icon}
            color={transaction.color}
            separator={index < recentExpenses.length - 1}
            onPress={() => router.push('/transacciones')}
          />
        ))}
      </Card>

      {/* Budget snapshot */}
      <Pressable
        onPress={() => router.push('/presupuestos')}
        accessibilityRole="button"
        accessibilityLabel="Ver presupuestos"
        className="mt-4"
      >
        <Card className="gap-3">
          <View className="flex-row items-center gap-4">
            <DonutChart
              segments={[
                {
                  id: 'gauge-used',
                  value: summary.spent,
                  color: '#2563EB',
                },
                { id: 'remaining', value: Math.max(0, summary.available), color: '#E2E8F0' },
              ]}
              size={88}
              strokeWidth={10}
              centerLabel={`${summary.percent}%`}
            />
            <View className="flex-1 flex-col gap-1">
              <Text className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                {summary.monthLabel}
              </Text>
              <Text className="text-[15px] font-bold text-ink">
                {formatUSD(summary.spent)} gastado
              </Text>
              <Text className="text-[13px] text-ink-secondary">
                de {formatUSD(summary.limit)}
              </Text>
              <View
                className="mt-1 flex-row self-start items-center gap-1 rounded-pill px-2.5 py-1"
                style={{ backgroundColor: withAlpha('#10B981', 0.1) }}
              >
                <Ionicons name="wallet-outline" size={12} color="#10B981" />
                <Text className="text-[11px] font-bold text-success">
                  Disponible {formatSignedUSD(summary.available)}
                </Text>
              </View>
            </View>
          </View>
          <View
            className="flex-row items-center justify-between rounded-input bg-canvas px-3 py-2"
            style={HAIRLINE_BORDER}
          >
            <Text className="text-xs font-semibold text-secondary">Ver presupuestos</Text>
            <Ionicons name="chevron-forward" size={14} color="#2563EB" />
          </View>
        </Card>
      </Pressable>

      {/* Top categories teaser (mirrors the budget snapshot detail) */}
      <View className="mt-6 mb-3 flex-row items-center justify-between">
        <Text className="text-[15px] font-bold text-ink">Categorías principales</Text>
        <Pressable
          onPress={() => router.push('/presupuestos')}
          accessibilityRole="link"
          accessibilityLabel="Ver todas las categorías"
        >
          <Text className="text-xs font-semibold text-secondary">Ver todas</Text>
        </Pressable>
      </View>
      <Card className="gap-3">
        {topBudgets.map((budget, index) => {
          const category = categories.find(item => item.id === budget.categoryId)!;
          return (
            <View
              key={budget.categoryId}
              className="flex-row items-center justify-between pb-3"
              style={index < topBudgets.length - 1 ? HAIRLINE_BOTTOM : undefined}
            >
              <View className="flex-row items-center gap-3">
                <View
                  className="h-9 w-9 items-center justify-center rounded-input"
                  style={{ backgroundColor: withAlpha(category.color, 0.1) }}
                >
                  <Ionicons name={category.icon} size={17} color={category.color} />
                </View>
                <View className="flex-col">
                  <Text className="text-[13px] font-semibold text-ink">{category.name}</Text>
                  <Text className="text-[11px] text-ink-secondary">
                    {formatUSD(budget.spent)} de {formatUSD(budget.limit)}
                  </Text>
                </View>
              </View>
              <View
                className="rounded-pill px-2 py-0.5"
                style={{ backgroundColor: withAlpha(category.color, 0.1) }}
              >
                <Text className="text-[11px] font-bold" style={{ color: category.color }}>
                  {budget.percent}%
                </Text>
              </View>
            </View>
          );
        })}
      </Card>
    </ScreenContainer>
  );
}
