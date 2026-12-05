// MOCK DATA — seed for the initial release. Replace with a real API client later; stores keep the same shape.
//
// Values, labels and categories mirror the design references in design-reference/
// (resumen.html, transacciones.html, presupuesto-categorias.html,
// presupuesto-periodos.html, reportes.html). Period labels use 2026 per the
// product spec while keeping the numeric values from the references.

import type { IconName } from '../lib/icons';

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export const CATEGORY_IDS = {
  HOUSING: 'vivienda',
  FOOD: 'alimentacion',
  TRANSPORT: 'transporte',
  ENTERTAINMENT: 'entretenimiento',
  HEALTH: 'salud',
  SERVICES: 'servicios',
  OTHERS: 'otros',
} as const;

export type CategoryId = (typeof CATEGORY_IDS)[keyof typeof CATEGORY_IDS] | `custom-${number}`;

export interface Category {
  id: CategoryId;
  name: string;
  description: string;
  color: string;
  icon: IconName;
}

export const CATEGORIES: ReadonlyArray<Category> = [
  {
    id: CATEGORY_IDS.HOUSING,
    name: 'Vivienda',
    description: 'Hipoteca, seguro y alícuota',
    color: '#2563EB',
    icon: 'home',
  },
  {
    id: CATEGORY_IDS.FOOD,
    name: 'Alimentación y Súper',
    description: 'Supermercados y despensa',
    color: '#10B981',
    icon: 'cart',
  },
  {
    id: CATEGORY_IDS.TRANSPORT,
    name: 'Transporte',
    description: 'Combustible, peajes y viajes',
    color: '#F59E0B',
    icon: 'car',
  },
  {
    id: CATEGORY_IDS.ENTERTAINMENT,
    name: 'Entretenimiento',
    description: 'Streaming, cine y eventos',
    color: '#B541FA',
    icon: 'musical-notes',
  },
  {
    id: CATEGORY_IDS.HEALTH,
    name: 'Salud y Bienestar',
    description: 'Farmacias y gimnasio',
    color: '#EC4899',
    icon: 'medkit',
  },
  {
    id: CATEGORY_IDS.SERVICES,
    name: 'Servicios y Tecnología',
    description: 'Luz, fibra y almacenamiento',
    color: '#6366F1',
    icon: 'flash',
  },
  {
    id: CATEGORY_IDS.OTHERS,
    name: 'Otros y ocio',
    description: 'Gastos varios y salidas',
    color: '#94A3B8',
    icon: 'grid',
  },
];

export const CATEGORY_MAP: Readonly<Record<CategoryId, Category>> = CATEGORIES.reduce(
  (acc, category) => {
    acc[category.id] = category;
    return acc;
  },
  {} as Record<CategoryId, Category>,
);

// ---------------------------------------------------------------------------
// Transactions (mirror transacciones.html rows; 4 extra rows cover the
// remaining categories so every category has at least one movement)
// ---------------------------------------------------------------------------

export const TRANSACTION_KINDS = {
  EXPENSE: 'gasto',
  INCOME: 'ingreso',
} as const;

export type TransactionKind = (typeof TRANSACTION_KINDS)[keyof typeof TRANSACTION_KINDS];

export interface Transaction {
  id: string;
  name: string;
  /** Payment-method subtitle shown under the name. */
  subtitle: string;
  /** Signed amount: negative for expenses, positive for income. */
  amount: number;
  kind: TransactionKind;
  /** Preformatted timestamp label, e.g. "18 May · 14:32". */
  dateLabel: string;
  occurredAt: number;
  accountId?: string;
  notes?: string;
  incomeCategory?: string;
  /** Expense category; null for income rows. */
  categoryId: CategoryId | null;
  icon: IconName;
  /** Icon tint color (category color for expenses, brand blue for income). */
  color: string;
}

const INCOME_COLOR = '#2563EB';

export const TRANSACTIONS: ReadonlyArray<Transaction> = [
  {
    id: 'tx-01',
    name: 'Supermercado Walmart',
    subtitle: 'Tarjeta de débito',
    amount: -85.4,
    kind: TRANSACTION_KINDS.EXPENSE,
    dateLabel: '18 May · 14:32',
    occurredAt: new Date(2026, 4, 18, 14, 32).getTime(),
    categoryId: CATEGORY_IDS.FOOD,
    icon: 'cart',
    color: '#10B981',
  },
  {
    id: 'tx-02',
    name: 'Gasolina Pemex',
    subtitle: 'Tarjeta de crédito',
    amount: -40.0,
    kind: TRANSACTION_KINDS.EXPENSE,
    dateLabel: '16 May · 08:15',
    occurredAt: new Date(2026, 4, 16, 8, 15).getTime(),
    categoryId: CATEGORY_IDS.TRANSPORT,
    icon: 'car',
    color: '#F59E0B',
  },
  {
    id: 'tx-03',
    name: 'Nómina Empresa',
    subtitle: 'Transferencia SPEI',
    amount: 2200.0,
    kind: TRANSACTION_KINDS.INCOME,
    dateLabel: '15 May · 09:30',
    occurredAt: new Date(2026, 4, 15, 9, 30).getTime(),
    categoryId: null,
    icon: 'briefcase',
    color: INCOME_COLOR,
  },
  {
    id: 'tx-04',
    name: 'Viaje Uber',
    subtitle: 'Tarjeta de débito',
    amount: -128.5,
    kind: TRANSACTION_KINDS.EXPENSE,
    dateLabel: '14 May · 10:30',
    occurredAt: new Date(2026, 4, 14, 10, 30).getTime(),
    categoryId: CATEGORY_IDS.TRANSPORT,
    icon: 'car-sport-outline',
    color: '#F59E0B',
  },
  {
    id: 'tx-05',
    name: 'Cena con amigos',
    subtitle: 'Efectivo',
    amount: -420.0,
    kind: TRANSACTION_KINDS.EXPENSE,
    dateLabel: '13 May · 21:45',
    occurredAt: new Date(2026, 4, 13, 21, 45).getTime(),
    categoryId: CATEGORY_IDS.OTHERS,
    icon: 'restaurant',
    color: '#94A3B8',
  },
  {
    id: 'tx-06',
    name: 'Suscripción Spotify',
    subtitle: 'Tarjeta de crédito',
    amount: -9.99,
    kind: TRANSACTION_KINDS.EXPENSE,
    dateLabel: '12 May · 02:00',
    occurredAt: new Date(2026, 4, 12, 2, 0).getTime(),
    categoryId: CATEGORY_IDS.ENTERTAINMENT,
    icon: 'musical-notes',
    color: '#B541FA',
  },
  {
    id: 'tx-07',
    name: 'Cinépolis',
    subtitle: 'Tarjeta de débito',
    amount: -186.0,
    kind: TRANSACTION_KINDS.EXPENSE,
    dateLabel: '11 May · 20:30',
    occurredAt: new Date(2026, 4, 11, 20, 30).getTime(),
    categoryId: CATEGORY_IDS.ENTERTAINMENT,
    icon: 'film',
    color: '#B541FA',
  },
  {
    id: 'tx-08',
    name: 'Proyecto Freelance',
    subtitle: 'Transferencia SPEI',
    amount: 450.0,
    kind: TRANSACTION_KINDS.INCOME,
    dateLabel: '10 May · 17:20',
    occurredAt: new Date(2026, 4, 10, 17, 20).getTime(),
    categoryId: null,
    icon: 'cash-outline',
    color: INCOME_COLOR,
  },
  {
    id: 'tx-09',
    name: 'Recibo de luz CFE',
    subtitle: 'Domiciliación',
    amount: -310.5,
    kind: TRANSACTION_KINDS.EXPENSE,
    dateLabel: '09 May · 11:20',
    occurredAt: new Date(2026, 4, 9, 11, 20).getTime(),
    categoryId: CATEGORY_IDS.SERVICES,
    icon: 'flash',
    color: '#6366F1',
  },
  {
    id: 'tx-10',
    name: 'Renta Mensual',
    subtitle: 'Transferencia',
    amount: -520.0,
    kind: TRANSACTION_KINDS.EXPENSE,
    dateLabel: '05 May · 10:00',
    occurredAt: new Date(2026, 4, 5, 10, 0).getTime(),
    categoryId: CATEGORY_IDS.HOUSING,
    icon: 'home',
    color: '#2563EB',
  },
  {
    id: 'tx-11',
    name: 'Farmacia Guadalajara',
    subtitle: 'Efectivo',
    amount: -32.8,
    kind: TRANSACTION_KINDS.EXPENSE,
    dateLabel: '02 May · 19:45',
    occurredAt: new Date(2026, 4, 2, 19, 45).getTime(),
    categoryId: CATEGORY_IDS.HEALTH,
    icon: 'medkit',
    color: '#EC4899',
  },
  {
    id: 'tx-12',
    name: 'Rendimientos CETES',
    subtitle: 'Depósito de inversión',
    amount: 200.0,
    kind: TRANSACTION_KINDS.INCOME,
    dateLabel: '01 May · 07:00',
    occurredAt: new Date(2026, 4, 1, 7, 0).getTime(),
    categoryId: null,
    icon: 'trending-up',
    color: INCOME_COLOR,
  },
];

// ---------------------------------------------------------------------------
// Budgets (mirror presupuesto-categorias.html)
// ---------------------------------------------------------------------------

export interface Budget {
  categoryId: CategoryId;
  spent: number;
  limit: number;
  /** Usage badge value, 0-100, as displayed in the design. */
  percent: number;
}

export const BUDGETS: ReadonlyArray<Budget> = [
  { categoryId: CATEGORY_IDS.HOUSING, spent: 1050.0, limit: 1500.0, percent: 70 },
  { categoryId: CATEGORY_IDS.FOOD, spent: 420.75, limit: 600.0, percent: 70 },
  { categoryId: CATEGORY_IDS.TRANSPORT, spent: 320.4, limit: 400.0, percent: 80 },
  { categoryId: CATEGORY_IDS.ENTERTAINMENT, spent: 210.3, limit: 300.0, percent: 70 },
  { categoryId: CATEGORY_IDS.HEALTH, spent: 150.0, limit: 200.0, percent: 75 },
  { categoryId: CATEGORY_IDS.SERVICES, spent: 240.0, limit: 300.0, percent: 80 },
  { categoryId: CATEGORY_IDS.OTHERS, spent: 489.05, limit: 700.0, percent: 70 },
];

export interface BudgetGlobalSummary {
  monthLabel: string;
  spent: number;
  limit: number;
  percent: number;
  available: number;
}

export const BUDGET_GLOBAL_SUMMARY: BudgetGlobalSummary = {
  monthLabel: 'Mayo 2026',
  spent: 2880.5,
  limit: 4000.0,
  percent: 72,
  available: 1119.5,
};

// ---------------------------------------------------------------------------
// Budget periods (mirror presupuesto-periodos.html; labels use 2026 per spec)
// ---------------------------------------------------------------------------

export const PERIOD_STATUSES = {
  WITHIN: 'within',
  ADJUSTED: 'adjusted',
  LIMIT: 'limit',
  OPTIMAL: 'optimal',
} as const;

export type PeriodStatus = (typeof PERIOD_STATUSES)[keyof typeof PERIOD_STATUSES];

export interface BudgetPeriodSummary {
  id: string;
  label: string;
  shortLabel: string;
  percent: number;
  spent: number;
  saved: number;
  limit: number;
  status: PeriodStatus;
  /** Status copy from the design reference ("Dentro del límite", etc.). */
  statusLabel: string;
  /** Short badge copy + tint used by the Historial Detallado rows. */
  badgeLabel: string;
  badgeColor: string;
}

export const BUDGET_PERIOD_SUMMARIES: ReadonlyArray<BudgetPeriodSummary> = [
  {
    id: 'period-may-2026',
    label: 'Mayo 2026',
    shortLabel: 'May',
    percent: 72,
    spent: 2880.5,
    saved: 1119.5,
    limit: 4000.0,
    status: PERIOD_STATUSES.WITHIN,
    statusLabel: 'Dentro del límite',
    badgeLabel: 'Saludable',
    badgeColor: '#2563EB',
  },
  {
    id: 'period-apr-2026',
    label: 'Abril 2026',
    shortLabel: 'Abr',
    percent: 88,
    spent: 3520.0,
    saved: 480.0,
    limit: 4000.0,
    status: PERIOD_STATUSES.ADJUSTED,
    statusLabel: 'Ajustado',
    badgeLabel: 'Alerta',
    badgeColor: '#F59E0B',
  },
  {
    id: 'period-mar-2026',
    label: 'Marzo 2026',
    shortLabel: 'Mar',
    percent: 95,
    spent: 3800.0,
    saved: 200.0,
    limit: 4000.0,
    status: PERIOD_STATUSES.LIMIT,
    statusLabel: 'Límite',
    badgeLabel: 'Alerta',
    badgeColor: '#EF4444',
  },
  {
    id: 'period-feb-2026',
    label: 'Febrero 2026',
    shortLabel: 'Feb',
    percent: 68,
    spent: 2720.0,
    saved: 1280.0,
    limit: 4000.0,
    status: PERIOD_STATUSES.OPTIMAL,
    statusLabel: 'Óptimo',
    badgeLabel: 'Ahorro',
    badgeColor: '#10B981',
  },
];

/** Monthly budget-execution bars ("Cumplimiento Mensual", Ene-May). */
export interface BudgetComplianceBar {
  id: string;
  label: string;
  percent: number;
  spent: number;
  saved: number;
  /** Savings-rate label shown above each bar, e.g. "+20%". */
  deltaLabel: string;
  color: string;
}

export const MONTHLY_COMPLIANCE_BARS: ReadonlyArray<BudgetComplianceBar> = [
  { id: 'compliance-ene', label: 'Ene', percent: 80, spent: 3200.0, saved: 800.0, deltaLabel: '+20%', color: '#2563EB' },
  { id: 'compliance-feb', label: 'Feb', percent: 68, spent: 2720.0, saved: 1280.0, deltaLabel: '+32%', color: '#10B981' },
  { id: 'compliance-mar', label: 'Mar', percent: 95, spent: 3800.0, saved: 200.0, deltaLabel: '+5%', color: '#EF4444' },
  { id: 'compliance-abr', label: 'Abr', percent: 88, spent: 3520.0, saved: 480.0, deltaLabel: '+12%', color: '#2563EB' },
  { id: 'compliance-may', label: 'May', percent: 72, spent: 2880.5, saved: 1119.5, deltaLabel: '+28%', color: '#2563EB' },
];

// ---------------------------------------------------------------------------
// Reports (mirror reportes.html)
// ---------------------------------------------------------------------------

export const KPI_UNITS = {
  USD: 'usd',
  PERCENT: 'percent',
} as const;

export type KpiUnit = (typeof KPI_UNITS)[keyof typeof KPI_UNITS];

export interface ReportKpi {
  id: string;
  label: string;
  /**
   * Raw value; negative for outflows. Formatted at render time via
   * src/lib/format.ts (formatUSD / formatSignedUSD / formatPercent).
   */
  value: number;
  unit: KpiUnit;
  deltaLabel: string;
  /** Value text color. */
  color: string;
  /** Delta badge color (may differ from the value color, per reportes.html). */
  deltaColor: string;
  icon: IconName;
}

export interface ReportSummary {
  rangeLabel: string;
  compareLabel: string;
  income: ReportKpi;
  expense: ReportKpi;
  savings: ReportKpi;
  savingsRate: ReportKpi;
}

export const REPORT_SUMMARY: ReportSummary = {
  rangeLabel: 'Mayo 2026',
  compareLabel: 'Abril 2026',
  income: {
    id: 'kpi-income',
    label: 'Ingreso total',
    value: 2850.0,
    unit: KPI_UNITS.USD,
    deltaLabel: '↑ 12%',
    color: '#10B981',
    deltaColor: '#10B981',
    icon: 'trending-up',
  },
  expense: {
    id: 'kpi-expense',
    label: 'Gasto total',
    value: -1450.75,
    unit: KPI_UNITS.USD,
    deltaLabel: '↑ 8%',
    color: '#EF4444',
    deltaColor: '#EF4444',
    icon: 'cart',
  },
  savings: {
    id: 'kpi-savings',
    label: 'Ahorro',
    value: 1399.25,
    unit: KPI_UNITS.USD,
    deltaLabel: '↑ 15%',
    color: '#B541FA',
    deltaColor: '#B541FA',
    icon: 'wallet',
  },
  savingsRate: {
    id: 'kpi-savings-rate',
    label: '% Ahorro',
    value: 49,
    unit: KPI_UNITS.PERCENT,
    deltaLabel: '↑ 6 pp',
    color: '#251E54',
    deltaColor: '#F59E0B',
    icon: 'pie-chart',
  },
};

// ---------------------------------------------------------------------------
// Chart series
// ---------------------------------------------------------------------------

export interface DonutSegment {
  id: string;
  label: string;
  value: number;
  percent: number;
  color: string;
}

/** "Gastos por categoría" donut (reportes.html / resumen.html legend). */
export const EXPENSE_BY_CATEGORY_DONUT: ReadonlyArray<DonutSegment> = [
  { id: 'donut-cat-vivienda', label: 'Vivienda', value: 520.0, percent: 35, color: '#2563EB' },
  { id: 'donut-cat-alimentacion', label: 'Alimentación', value: 320.5, percent: 22, color: '#10B981' },
  { id: 'donut-cat-transporte', label: 'Transporte', value: 210.25, percent: 14, color: '#F59E0B' },
  { id: 'donut-cat-entretenimiento', label: 'Entretenimiento', value: 180.0, percent: 12, color: '#B541FA' },
  { id: 'donut-cat-salud', label: 'Salud', value: 120.0, percent: 8, color: '#EC4899' },
  { id: 'donut-cat-otros', label: 'Otros', value: 100.0, percent: 7, color: '#94A3B8' },
];

/** "Gasto por método" donut (reportes.html). */
export const EXPENSE_BY_METHOD_DONUT: ReadonlyArray<DonutSegment> = [
  { id: 'donut-met-debito', label: 'T. Débito', value: 620.5, percent: 43, color: '#3B82F6' },
  { id: 'donut-met-efectivo', label: 'Efectivo', value: 410.0, percent: 28, color: '#10B981' },
  { id: 'donut-met-credito', label: 'T. Crédito', value: 290.25, percent: 20, color: '#F59E0B' },
  { id: 'donut-met-transferencia', label: 'Transferencia', value: 130.0, percent: 9, color: '#8B5CF6' },
];

export const DONUT_TOTAL_EXPENSE = 1450.75;

export interface MonthlyPoint {
  id: string;
  label: string;
  value: number;
}

/**
 * "Evolución de gastos" 6-point monthly line series. Values for Ene-Abr are
 * derived from the reference SVG pixel positions against its $0-$2,000 grid;
 * May matches the real monthly expense total ($1,450.75, "+8% vs Abril").
 * Dic extends the series to 6 points per the product spec.
 */
export const EXPENSE_TREND_LINE: ReadonlyArray<MonthlyPoint> = [
  { id: 'trend-dic', label: 'Dic', value: 950 },
  { id: 'trend-ene', label: 'Ene', value: 750 },
  { id: 'trend-feb', label: 'Feb', value: 1217 },
  { id: 'trend-mar', label: 'Mar', value: 1550 },
  { id: 'trend-abr', label: 'Abr', value: 1343 },
  { id: 'trend-may', label: 'May', value: 1450.75 },
];

/**
 * Comparison series ("Abril", dotted line in reportes.html). Ene-May values
 * derive from the reference dotted-line pixel positions against its $0-$2,000
 * grid; Dic extends the series to match the 6-point current-period line.
 */
export const EXPENSE_TREND_LINE_PREVIOUS: ReadonlyArray<MonthlyPoint> = [
  { id: 'trend-prev-dic', label: 'Dic', value: 500 },
  { id: 'trend-prev-ene', label: 'Ene', value: 500 },
  { id: 'trend-prev-feb', label: 'Feb', value: 917 },
  { id: 'trend-prev-mar', label: 'Mar', value: 833 },
  { id: 'trend-prev-abr', label: 'Abr', value: 283 },
  { id: 'trend-prev-may', label: 'May', value: 1000 },
];

export interface TopExpense {
  rank: number;
  name: string;
  detail: string;
  /** Positive amount; screens render it signed. */
  amount: number;
  percentOfTotal: number;
  categoryId: CategoryId;
}

/** "Top de gastos" list (reportes.html, displayed order preserved). */
export const TOP_EXPENSES: ReadonlyArray<TopExpense> = [
  { rank: 1, name: 'Supermercado', detail: 'Walmart', amount: 85.4, percentOfTotal: 5.9, categoryId: CATEGORY_IDS.FOOD },
  { rank: 2, name: 'Renta', detail: 'Departamento', amount: 520.0, percentOfTotal: 35.9, categoryId: CATEGORY_IDS.HOUSING },
  { rank: 3, name: 'Gasolina', detail: 'Pemex', amount: 40.0, percentOfTotal: 2.8, categoryId: CATEGORY_IDS.TRANSPORT },
  { rank: 4, name: 'Spotify', detail: 'Suscripción', amount: 9.99, percentOfTotal: 0.7, categoryId: CATEGORY_IDS.ENTERTAINMENT },
  { rank: 5, name: 'Farmacia', detail: 'Medicamentos', amount: 32.8, percentOfTotal: 2.3, categoryId: CATEGORY_IDS.HEALTH },
];

/** Current period shown in month pills across the app. */
export const CURRENT_PERIOD_LABEL = 'Mayo 2026';
