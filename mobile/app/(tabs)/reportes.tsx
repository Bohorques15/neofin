import { useBudgetsStore } from '../../src/store/budgets';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'uniwind/components';
import { Card } from '../../src/components/Card';
import { IconBadge } from '../../src/components/IconBadge';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { SegmentedControl } from '../../src/components/SegmentedControl';
import { BarChart } from '../../src/components/charts/BarChart';
import { DonutChart } from '../../src/components/charts/DonutChart';
import { LineChart } from '../../src/components/charts/LineChart';
import { HAIRLINE_BOTTOM } from '../../src/components/tokens';
import { withAlpha } from '../../src/lib/color';
import { formatUSD, formatPercent, formatSignedUSD } from '../../src/lib/format';
import {
  DONUT_TOTAL_EXPENSE,
  EXPENSE_BY_CATEGORY_DONUT,
  EXPENSE_BY_METHOD_DONUT,
  EXPENSE_TREND_LINE,
  EXPENSE_TREND_LINE_PREVIOUS,
  KPI_UNITS,
  MONTHLY_COMPLIANCE_BARS,
  REPORT_SUMMARY,
  TOP_EXPENSES,
  type DonutSegment,
  type ReportKpi,
} from '../../src/data/mock';

const REPORT_TABS = {
  SUMMARY: 'resumen',
  EXPENSES: 'gastos',
  INCOME: 'ingresos',
  COMPARATIVE: 'comparativo',
} as const;

type ReportTab = (typeof REPORT_TABS)[keyof typeof REPORT_TABS];

const TAB_OPTIONS = [
  { value: REPORT_TABS.SUMMARY, label: 'Resumen' },
  { value: REPORT_TABS.EXPENSES, label: 'Gastos' },
  { value: REPORT_TABS.INCOME, label: 'Ingresos' },
  { value: REPORT_TABS.COMPARATIVE, label: 'Comparativo' },
] as const;

const HAIRLINE_TOP = {
  borderTopWidth: StyleSheet.hairlineWidth,
  borderTopColor: 'rgba(226, 232, 240, 0.6)',
} as const;

/** Renders the raw KPI value through format.ts: signed currency for outflows,
 *  plain currency otherwise, percent for ratio KPIs (byte-identical to the ref). */
function formatKpiValue(kpi: ReportKpi): string {
  if (kpi.unit === KPI_UNITS.PERCENT) {
    return formatPercent(kpi.value);
  }
  return kpi.value < 0 ? formatSignedUSD(kpi.value) : formatUSD(kpi.value);
}

function KpiCard({ kpi }: { kpi: ReportKpi }) {
  return (
    <Card className="flex-1 flex-col gap-1 p-3">
      <Text className="text-[11px] font-semibold text-ink-secondary" numberOfLines={1}>
        {kpi.label}
      </Text>
      <Text className="text-[13px] font-bold tracking-tight" style={{ color: kpi.color }}>
        {formatKpiValue(kpi)}
      </Text>
      <View
        className="self-start rounded-pill px-1.5 py-0.5"
        style={{ backgroundColor: withAlpha(kpi.deltaColor, 0.1) }}
      >
        <Text className="text-[10px] font-bold" style={{ color: kpi.deltaColor }}>
          {kpi.deltaLabel}
        </Text>
      </View>
    </Card>
  );
}

function KpiGrid() {
  const { expense, income, savings, savingsRate } = REPORT_SUMMARY;
  return (
    <View className="flex-col gap-2.5">
      <View className="flex-row gap-2.5">
        <KpiCard kpi={expense} />
        <KpiCard kpi={income} />
      </View>
      <View className="flex-row gap-2.5">
        <KpiCard kpi={savings} />
        <KpiCard kpi={savingsRate} />
      </View>
    </View>
  );
}

function EvolutionCard() {
  return (
    <Card className="mt-4 gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-bold text-ink">Evolución de gastos</Text>
        <View className="flex-row items-center gap-1 rounded-input bg-canvas px-2.5 py-1">
          <Text className="text-[11px] font-bold text-ink-secondary">Mensual</Text>
          <Ionicons name="chevron-down" size={11} color="#64748B" />
        </View>
      </View>
      <LineChart
        points={EXPENSE_TREND_LINE}
        comparePoints={EXPENSE_TREND_LINE_PREVIOUS}
        height={176}
      />
      <View
        className="flex-row items-center justify-center gap-6 pt-2"
        style={HAIRLINE_TOP}
      >
        <View className="flex-row items-center gap-1.5">
          <View className="h-1 w-3.5 rounded-pill bg-secondary" />
          <Text className="text-[11px] font-semibold text-ink-secondary">Mayo 2026</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View
            style={{
              width: 14,
              borderBottomWidth: 2,
              borderStyle: 'dashed',
              borderColor: '#94A3B8',
            }}
          />
          <Text className="text-[11px] font-semibold text-ink-muted">Abril 2026</Text>
        </View>
      </View>
      <View className="flex-row items-center justify-between rounded-input bg-canvas p-3.5">
        <View className="flex-col">
          <Text className="text-[10px] uppercase tracking-wide text-ink-secondary">
            Gasto total mayo
          </Text>
          <View className="mt-0.5 flex-row items-center gap-2">
            <Text className="text-[15px] font-bold text-ink">
              {formatUSD(DONUT_TOTAL_EXPENSE)}
            </Text>
            <View
              className="rounded-pill px-1.5 py-0.5"
              style={{ backgroundColor: withAlpha('#EF4444', 0.1) }}
            >
              <Text className="text-[10px] font-semibold text-expense">↑ 8%</Text>
            </View>
          </View>
        </View>
        <Text className="text-[10px] text-ink-muted">vs Abril 2026</Text>
      </View>
    </Card>
  );
}

function DonutCard({
  title,
  segments,
}: {
  title: string;
  segments: ReadonlyArray<DonutSegment>;
}) {
  return (
    <Card className="flex-1 flex-col gap-2 p-3">
      <Text className="text-xs font-bold text-ink">{title}</Text>
      <View className="my-1 items-center">
        <DonutChart
          segments={segments}
          size={112}
          strokeWidth={14}
          centerLabel={formatUSD(DONUT_TOTAL_EXPENSE)}
          centerCaption="Total"
        />
      </View>
      <View className="flex-col gap-1.5">
        {segments.map((segment) => (
          <View key={segment.id} className="flex-row items-center justify-between">
            <View className="min-w-0 flex-1 flex-row items-center gap-1.5 pr-1">
              <View
                className="h-2 w-2 rounded-pill"
                style={{ backgroundColor: segment.color }}
              />
              <Text className="text-[10px] font-medium text-ink-secondary" numberOfLines={1}>
                {segment.label}
              </Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Text className="text-[10px] font-semibold text-ink">
                {formatUSD(segment.value)}
              </Text>
              <Text className="w-7 text-right text-[9px] text-ink-muted">
                {formatPercent(segment.percent)}
              </Text>
            </View>
          </View>
        ))}
      </View>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Ver detalle de ${title}`}
        className="mt-1 flex-row items-center justify-center gap-1 pt-2"
        style={HAIRLINE_TOP}
      >
        <Text className="text-[11px] font-bold text-secondary">Ver detalle</Text>
        <Ionicons name="chevron-forward" size={11} color="#2563EB" />
      </Pressable>
    </Card>
  );
}

function TopExpensesCard() {
  const categories = useBudgetsStore((state) => state.categories);
  return (
    <Card className="mt-4">
      <View
        className="flex-row items-center justify-between pb-2"
        style={HAIRLINE_BOTTOM}
      >
        <Text className="text-xs font-bold text-ink">Top de gastos</Text>
        <View className="flex-row items-center gap-5">
          <Text className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            Monto
          </Text>
          <Text className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            % del total
          </Text>
        </View>
      </View>
      {TOP_EXPENSES.map((expense, index) => {
        const category = categories.find((item) => item.id === expense.categoryId)!;
        return (
          <View
            key={`${expense.rank}-${expense.name}`}
            className="flex-row items-center justify-between py-2.5"
            style={index < TOP_EXPENSES.length - 1 ? HAIRLINE_BOTTOM : undefined}
          >
            <View className="min-w-0 flex-1 flex-row items-center gap-2.5 pr-2">
              <Text className="w-3 text-xs font-bold text-ink-muted">{expense.rank}</Text>
              <IconBadge icon={category.icon} color={category.color} size={36} />
              <View className="min-w-0 flex-col">
                <Text className="text-xs font-bold text-ink" numberOfLines={1}>
                  {expense.name}
                </Text>
                <Text className="text-[10px] font-medium text-ink-muted" numberOfLines={1}>
                  {expense.detail}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center gap-3">
              <Text className="text-xs font-bold text-ink">
                {formatSignedUSD(-expense.amount)}
              </Text>
              <Text className="w-10 text-right text-[11px] font-bold text-ink-muted">
                {formatPercent(expense.percentOfTotal, 1)}
              </Text>
            </View>
          </View>
        );
      })}
    </Card>
  );
}

function ComplianceCard() {
  const bars = MONTHLY_COMPLIANCE_BARS.map((bar) => ({
    id: bar.id,
    label: bar.label,
    value: bar.spent,
    color: bar.color,
    valueLabel: bar.deltaLabel,
  }));
  return (
    <Card className="mt-4 gap-3">
      <View className="flex-col">
        <Text className="text-sm font-bold text-ink">Cumplimiento mensual</Text>
        <Text className="mt-0.5 text-[13px] text-ink-secondary">
          Presupuesto ({formatUSD(4000)}) vs Gasto Real
        </Text>
      </View>
      <BarChart bars={bars} maxValue={4000} height={176} />
    </Card>
  );
}

export default function ReportesScreen() {
  const categories = useBudgetsStore((state) => state.categories);
  const expenseSegments = EXPENSE_BY_CATEGORY_DONUT.map((segment) => {
    const category = categories.find((item) => `donut-cat-${item.id}` === segment.id);
    return category ? { ...segment, label: category.name } : segment;
  });
  // Report tab is screen-local UI state (not part of the stores contract).
  const [tab, setTab] = useState<ReportTab>(REPORT_TABS.SUMMARY);

  const showKpis = tab !== REPORT_TABS.COMPARATIVE;
  const showEvolution =
    tab === REPORT_TABS.SUMMARY ||
    tab === REPORT_TABS.INCOME ||
    tab === REPORT_TABS.COMPARATIVE;
  const showDonuts = tab === REPORT_TABS.SUMMARY || tab === REPORT_TABS.EXPENSES;
  const showTopExpenses = tab === REPORT_TABS.SUMMARY || tab === REPORT_TABS.EXPENSES;
  const showCompliance = tab === REPORT_TABS.COMPARATIVE;

  return (
    <ScreenContainer>
      <ScreenHeader title="Reportes" subtitle="Analiza tus finanzas" />

      <SegmentedControl
        options={TAB_OPTIONS}
        value={tab}
        onChange={(value: ReportTab) => setTab(value)}
      />

      <View className="mt-4">
        {showKpis ? <KpiGrid /> : null}
        {showEvolution ? <EvolutionCard /> : null}
        {showDonuts ? (
          <View className="mt-4 flex-row gap-3">
            <DonutCard title="Gastos por categoría" segments={expenseSegments} />
            <DonutCard title="Gasto por método" segments={EXPENSE_BY_METHOD_DONUT} />
          </View>
        ) : null}
        {showTopExpenses ? <TopExpensesCard /> : null}
        {showCompliance ? <ComplianceCard /> : null}
      </View>
    </ScreenContainer>
  );
}
