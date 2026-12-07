import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'uniwind/components';
import { FilterPills } from '../../src/components/FilterPills';
import { BudgetRow } from '../../src/components/BudgetRow';
import { Card } from '../../src/components/Card';
import { IconBadge } from '../../src/components/IconBadge';
import { MonthPill } from '../../src/components/MonthPill';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { SegmentedControl } from '../../src/components/SegmentedControl';
import { BarChart } from '../../src/components/charts/BarChart';
import { DonutChart } from '../../src/components/charts/DonutChart';
import { HAIRLINE_BORDER, HAIRLINE_BOTTOM } from '../../src/components/tokens';
import { formatUSD, formatSignedUSD } from '../../src/lib/format';
import {
  BUDGET_VIEWS,
  useBudgetsStore,
  useSelectedBudget,
  type BudgetView,
} from '../../src/store/budgets';
import { BudgetForm } from '../../src/components/BudgetForm';

const VIEW_OPTIONS = [
  { value: BUDGET_VIEWS.RESUMEN, label: 'Resumen' },
  { value: BUDGET_VIEWS.CATEGORIES, label: 'Por categorías' },
  { value: BUDGET_VIEWS.PERIODS, label: 'Por periodos' },
] as const;

const CHART_GROUPS = [
  { id: 'mes', label: 'Mensual' },
  { id: 'quincena', label: 'Quincenal' },
  { id: 'trimestre', label: 'Trimestral' },
  { id: 'año', label: 'Anual' },
];

const SAVINGS_GREEN = '#10B981';

/** Global radial gauge card mirrored from presupuesto-categorias.html. */
function GlobalBudgetCard() {
  const summary = useSelectedBudget();
  const setView = useBudgetsStore((state) => state.setView);
  return (
    <Card className="gap-4">
      <View className="gap-2">
        <View className="flex-col">
          <Text className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">
            Periodo seleccionado
          </Text>
          <Text className="text-[15px] font-bold text-ink">Presupuesto Global</Text>
        </View>
        <View className="max-w-full self-start">
          <MonthPill
            label={summary.monthLabel}
            onPress={() => setView('periodos')}
          />
        </View>
      </View>
      <View className="flex-row items-center gap-4">
        <DonutChart
          segments={[
            { id: 'radial-used', value: summary.spent, color: '#2563EB' },
            { id: 'remaining', value: Math.max(0, summary.available), color: '#E2E8F0' },
          ]}
          size={96}
          strokeWidth={11}
          centerLabel={`${summary.percent}%`}
          centerCaption="usado"
        />
        <View className="flex-1 flex-col">
          <Text className="text-xl font-bold text-ink">{formatUSD(summary.spent)}</Text>
          <View className="mt-0.5 flex-row items-center justify-between">
            <Text className="text-[13px] text-ink-secondary">Gastado</Text>
            <Text className="text-[13px] text-ink-secondary">de {formatUSD(summary.limit)}</Text>
          </View>
          <View className="mt-2.5 flex-row items-center justify-between rounded-input bg-canvas px-2.5 py-1.5">
            <View className="flex-row items-center gap-1">
              <Ionicons name="wallet-outline" size={13} color={SAVINGS_GREEN} />
              <Text className="text-[11px] text-ink-secondary">Disponible</Text>
            </View>
            <Text className={summary.available < 0 ? "text-[13px] font-bold text-expense" : "text-[13px] font-bold text-success"}>
              {formatSignedUSD(summary.available)}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
}

export default function PresupuestosScreen() {
  const { view, setView, periods, selectPeriod, categories, selectedId, isLoading, isError, retry } = useBudgetsStore();
  const { budgets } = useSelectedBudget();
  const topBudgets = [...budgets].sort((a, b) => b.spent - a.spent).slice(0, 3);
  const { width, fontScale } = useWindowDimensions();
  const showNewLabel = width >= 360 && fontScale <= 1.15;
  const [form, setForm] = useState<'period' | 'category' | null>(null);
  const [group, setGroup] = useState('mes');
  const [sorted, setSorted] = useState(false);
  const history = [...periods]
    .sort((a, b) => b.start - a.start);

  const chartGroups = new Map<string, { label: string; spent: number; limit: number }>();
  for (const period of history) {
    // Monthly, quarterly and annual comparisons use monthly plans once each.
    if ((group === 'quincena') !== (period.interval !== 'mensual')) continue;
    const date = new Date(period.start);
    const year = date.getFullYear();
    let id = period.id;
    let label = date.toLocaleDateString('es-MX', { month: 'short' });
    if (group === 'trimestre') {
      label = `T${Math.floor(date.getMonth() / 3) + 1}`;
      id = `${year}-${label}`;
    } else if (group === 'año') {
      id = label = String(year);
    } else if (group === 'quincena') {
      label += period.interval === 'primera' ? ' 1ª' : ' 2ª';
    }
    const entry = chartGroups.get(id) ?? { label, spent: 0, limit: 0 };
    entry.spent += period.spent;
    entry.limit += period.limit;
    chartGroups.set(id, entry);
  }
  const bars = [...chartGroups]
    .slice(0, 5)
    .reverse()
    .map(([id, item]) => ({
      id,
      label: item.label,
      value: item.spent,
      color: '#2563EB',
      valueLabel: Math.round((100 * item.spent) / item.limit) + '%',
    }));
  const listedBudgets = sorted ? [...budgets].sort((a, b) => b.percent - a.percent) : budgets;

  return (
    <ScreenContainer>
      <ScreenHeader
        title="Presupuestos"
        subtitle="Controla tus límites y periodos"
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Nuevo presupuesto"
            onPress={() => setForm('period')}
            className="min-h-11 min-w-11 flex-row items-center justify-center gap-1 rounded-pill bg-primary px-3"
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            {showNewLabel ? <Text className="text-xs font-bold text-white">Nuevo</Text> : null}
          </Pressable>
        }
      />
      {isLoading && <Text>Cargando presupuestos…</Text>}
      {isError && <Text onPress={() => void retry()}>No se pudieron cargar los presupuestos. Reintentar</Text>}
      <SegmentedControl
        options={VIEW_OPTIONS}
        value={view}
        onChange={(value: BudgetView) => setView(value)}
      />

      {/* ---------------------------------------------------- Resumen panel */}
      {view === BUDGET_VIEWS.RESUMEN ? (
        <View className="mt-4 flex-col">
          <GlobalBudgetCard />
          <View className="mt-6 mb-3 flex-row items-center justify-between">
            <Text className="text-[15px] font-bold text-ink">Categorías principales</Text>
            <Pressable
              onPress={() => setView(BUDGET_VIEWS.CATEGORIES)}
              accessibilityRole="link"
              accessibilityLabel="Ver todas las categorías"
            >
              <Text className="text-xs font-semibold text-secondary">Ver todas</Text>
            </Pressable>
          </View>
          <Card>
            {!topBudgets.length && (
              <Text className="text-ink-secondary">Agrega una categoría para ver su avance.</Text>
            )}
            {topBudgets.map((budget, index) => {
              const category = categories.find((item) => item.id === budget.categoryId);
              if (!category) return null;
              return (
                <View
                  key={budget.categoryId}
                  style={
                    index < topBudgets.length - 1
                      ? { ...HAIRLINE_BOTTOM, marginBottom: 8, paddingBottom: 8 }
                      : undefined
                  }
                >
                  <BudgetRow
                    label={category.name}
                    percent={budget.percent}
                    spent={budget.spent}
                    limit={budget.limit}
                    color={category.color}
                  />
                </View>
              );
            })}
          </Card>
        </View>
      ) : null}

      {/* ---------------------------------------------- Por categorías panel */}
      {view === BUDGET_VIEWS.CATEGORIES ? (
        <View className="mt-4 flex-col">
          <GlobalBudgetCard />
          <View className="mt-6 mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              <Text className="text-[15px] font-bold text-ink">Categorías</Text>
              <View className="rounded-pill bg-canvas px-2 py-0.5">
                <Text className="text-[10px] font-bold text-ink-secondary">
                  {budgets.length} activas
                </Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ordenar categorías por porcentaje usado"
              accessibilityState={{ selected: sorted }}
              onPress={() => setSorted(!sorted)}
              className="flex-row items-center gap-1"
            >
              <Ionicons name="options-outline" size={15} color="#2563EB" />
              <Text className="text-[13px] font-bold text-secondary">Ordenar</Text>
            </Pressable>
          </View>
          {listedBudgets.map((budget) => {
            const category = categories.find((item) => item.id === budget.categoryId);
              if (!category) return null;
            return (
              <Card key={budget.categoryId} className="mb-3 flex-row items-center gap-3">
                <IconBadge icon={category.icon} color={category.color} />
                <View className="flex-1">
                  <BudgetRow
                    label={category.name}
                    subtitle={category.description}
                    percent={budget.percent}
                    spent={budget.spent}
                    limit={budget.limit}
                    color={category.color}
                  />
                </View>
              </Card>
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={() => setForm(selectedId ? 'category' : 'period')}
            accessibilityLabel="Crear nueva categoría de presupuesto"
            className="mt-1 flex-row items-center justify-center gap-2 rounded-card bg-canvas py-4"
            style={HAIRLINE_BORDER}
          >
            <View className="h-7 w-7 items-center justify-center rounded-pill bg-primary">
              <Ionicons name="add" size={15} color="#FFFFFF" />
            </View>
            <Text className="text-[15px] font-bold text-ink">
              Crear nueva categoría de presupuesto
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* ------------------------------------------------ Por periodos panel */}
      {view === BUDGET_VIEWS.PERIODS ? (
        <View className="mt-4 flex-col">
          <Card className="mb-4 gap-3">
            <Text className="font-bold text-ink">Gasto por periodo</Text>
            <FilterPills
              options={CHART_GROUPS}
              selectedId={group}
              onSelect={(value) => setGroup(value ?? 'mes')}
            />
            {bars.length ? (
              <BarChart bars={bars} height={176} />
            ) : (
              <Text className="text-ink-secondary">Aún no hay presupuestos quincenales.</Text>
            )}
          </Card>
          {history.map((period) => (
            <Pressable
              key={period.id}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedId === period.id }}
              onPress={() => selectPeriod(period.id)}
              className="mb-3"
            >
              <Card className="gap-1">
                <Text className="font-bold text-ink">{period.label}</Text>
                <Text className="text-ink-secondary">
                  {formatUSD(period.spent)} gastado de {formatUSD(period.limit)}
                </Text>
                <Text className="font-semibold text-ink">
                  Disponible {formatUSD(period.available)}
                </Text>
              </Card>
            </Pressable>
          ))}
        </View>
      ) : null}
      {form && <BudgetForm category={form === 'category'} onClose={() => setForm(null)} />}
    </ScreenContainer>
  );
}
