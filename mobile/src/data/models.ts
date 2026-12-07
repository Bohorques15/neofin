import type { IconName } from '../lib/icons';

export type CategoryId = string;

export interface Category {
  id: CategoryId;
  name: string;
  description: string;
  color: string;
  icon: IconName;
}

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

export interface Budget {
  categoryId: CategoryId;
  spent: number;
  limit: number;
  /** Usage badge value, 0-100, as displayed in the design. */
  percent: number;
}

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

export interface DonutSegment {
  id: string;
  label: string;
  value: number;
  percent: number;
  color: string;
}

/** "Gastos por categoría" donut (reportes.html / resumen.html legend). */
