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
import { KPI_UNITS, type DonutSegment, type ReportKpi } from '../../src/data/models';
import { changeLabel, monthLabel, useReport, type Report } from '../../src/lib/reports';
import { PAYMENT_METHODS, type PaymentMethod } from '../../src/store/transactions';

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

function KpiGrid({ report }: { report: Report }) {
  const { current, previous } = report;
  const net = current.incomeCents - current.expenseCents;
  const previousNet = previous.incomeCents - previous.expenseCents;
  const rate = current.incomeCents ? 100 * net / current.incomeCents : 0;
  const kpi = (id: string, label: string, value: number, deltaLabel: string, color: string, icon: ReportKpi['icon'], unit: ReportKpi['unit'] = KPI_UNITS.USD): ReportKpi =>
    ({ id, label, value, deltaLabel, color, deltaColor: color, icon, unit });
  const expense = kpi('expense', 'Gasto total', -current.expenseCents / 100, changeLabel(current.expenseCents, previous.expenseCents), '#EF4444', 'cart');
  const income = kpi('income', 'Ingreso total', current.incomeCents / 100, changeLabel(current.incomeCents, previous.incomeCents), '#22C55E', 'trending-up');
  const savings = kpi('savings', 'Ahorro', net / 100, changeLabel(net, previousNet), '#B541FA', 'wallet');
  const savingsRate = kpi('rate', '% Ahorro', rate, previous.incomeCents
    ? `${(rate - 100 * previousNet / previous.incomeCents).toFixed(1)} pp vs. mes anterior`
    : 'Sin base de comparación', '#251E54', 'pie-chart', KPI_UNITS.PERCENT);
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

function EvolutionCard({ report }: { report: Report }) {
  const points = report.trend.map((point) => ({
    id: point.month, label: monthLabel(point.month, true), value: point.expenseCents / 100,
  }));
  return (
    <Card className="mt-4 gap-3">
      <Text className="text-sm font-bold text-ink">Evolución de gastos</Text>
      {points.length ? <LineChart points={points} height={176} /> : <Text>No hay gastos en el periodo.</Text>}
      <Text className="text-ink-secondary">{changeLabel(report.current.expenseCents, report.previous.expenseCents)}</Text>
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
          centerLabel={formatUSD(segments.reduce((sum, segment) => sum + segment.value, 0))}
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

function TopExpensesCard({ report }: { report: Report }) {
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
      {report.topExpenses.length === 0 && <Text className="py-2">No hay gastos registrados.</Text>}
      {report.topExpenses.map((expense, index) => {
        return (
          <View
            key={expense.id}
            className="flex-row items-center justify-between py-2.5"
            style={index < report.topExpenses.length - 1 ? HAIRLINE_BOTTOM : undefined}
          >
            <View className="min-w-0 flex-1 flex-row items-center gap-2.5 pr-2">
              <Text className="w-3 text-xs font-bold text-ink-muted">{index + 1}</Text>
              <IconBadge icon="receipt-outline" color="#2563EB" size={36} />
              <View className="min-w-0 flex-col">
                <Text className="text-xs font-bold text-ink" numberOfLines={1}>
                  {expense.name}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center gap-3">
              <Text className="text-xs font-bold text-ink">
                {formatSignedUSD(-expense.expenseCents / 100)}
              </Text>
              <Text className="w-10 text-right text-[11px] font-bold text-ink-muted">
                {formatPercent(100 * expense.expenseCents / report.current.expenseCents, 1)}
              </Text>
            </View>
          </View>
        );
      })}
    </Card>
  );
}

function ComplianceCard({ report }: { report: Report }) {
  const bars = report.compliance.map((bar) => ({
    id: bar.month,
    label: monthLabel(bar.month, true),
    value: bar.expenseCents / 100,
    color: bar.expenseCents > bar.limitCents ? '#EF4444' : '#2563EB',
    valueLabel: formatPercent(100 * bar.expenseCents / bar.limitCents),
  }));
  return (
    <Card className="mt-4 gap-3">
      <View className="flex-col">
        <Text className="text-sm font-bold text-ink">Cumplimiento mensual</Text>
        <Text className="mt-0.5 text-[13px] text-ink-secondary">
          Gasto real y porcentaje del límite mensual
        </Text>
      </View>
      {bars.length ? <BarChart bars={bars} height={176} /> : <Text>No hay presupuestos mensuales.</Text>}
    </Card>
  );
}

export default function ReportesScreen() {
  const categories = useBudgetsStore((state) => state.categories);
  const query = useReport();
  const report = query.data;
  const [tab, setTab] = useState<ReportTab>(REPORT_TABS.SUMMARY);
  if (!report) return (
    <ScreenContainer>
      <ScreenHeader title="Reportes" />
      <Text>{query.isError ? 'No se pudo cargar el reporte.' : 'Cargando reporte…'}</Text>
      {query.isError && <Text onPress={() => void query.refetch()}>Reintentar</Text>}
    </ScreenContainer>
  );
  const toSegment = (id: string, value: number, label: string, color: string): DonutSegment => ({
    id, label, color, value: value / 100, percent: 100 * value / report.current.expenseCents,
  });
  const expenseSegments = report.categories.map(({ key, expenseCents }) => {
    const category = categories.find((item) => item.id === key);
    return toSegment(key, expenseCents, category?.name ?? 'Sin categoría', category?.color ?? '#94A3B8');
  });
  const methodColors: Record<PaymentMethod, string> = {
    efectivo: '#10B981', debito: '#2563EB', credito: '#F59E0B', transferencia: '#8B5CF6',
  };
  const methodSegments = report.methods.map(({ key, expenseCents }) =>
    toSegment(key, expenseCents, PAYMENT_METHODS[key as PaymentMethod] ?? key, methodColors[key as PaymentMethod] ?? '#94A3B8'));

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
      <ScreenHeader title="Reportes" subtitle={monthLabel(report.month)} />

      <SegmentedControl
        options={TAB_OPTIONS}
        value={tab}
        onChange={(value: ReportTab) => setTab(value)}
      />

      <View className="mt-4">
        {showKpis ? <KpiGrid report={report} /> : null}
        {showEvolution ? <EvolutionCard report={report} /> : null}
        {showDonuts ? (
          <View className="mt-4 flex-row gap-3">
            <DonutCard title="Gastos por categoría" segments={expenseSegments} />
            <DonutCard title="Gasto por método" segments={methodSegments} />
          </View>
        ) : null}
        {showTopExpenses ? <TopExpensesCard report={report} /> : null}
        {showCompliance ? <ComplianceCard report={report} /> : null}
      </View>
    </ScreenContainer>
  );
}
