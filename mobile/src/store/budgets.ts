import { create } from 'zustand';
import {
  BUDGETS,
  BUDGET_PERIOD_SUMMARIES,
  CATEGORIES,
  TRANSACTIONS,
  type Budget,
  type Category,
  type CategoryId,
  type Transaction,
} from '../data/mock';
import { useTransactionsStore } from './transactions';

export const BUDGET_VIEWS = {
  RESUMEN: 'resumen',
  CATEGORIES: 'categorias',
  PERIODS: 'periodos',
} as const;
export type BudgetView = (typeof BUDGET_VIEWS)[keyof typeof BUDGET_VIEWS];
export type Interval = 'mensual' | 'primera' | 'segunda';

interface Period {
  id: string;
  label: string;
  interval: Interval;
  start: number;
  end: number;
  limit: number;
  openingSpent: number;
  allocations: readonly Budget[];
  seeded: boolean;
}

function makePeriod(month: Date, interval: Interval, limit: number): Period {
  const year = month.getFullYear();
  const index = month.getMonth();
  const start = new Date(year, index, interval === 'segunda' ? 16 : 1);
  const end = interval === 'primera' ? new Date(year, index, 16) : new Date(year, index + 1, 1);
  const monthName = month.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  const range =
    interval === 'mensual'
      ? ''
      : interval === 'primera'
      ? ' · 1–15'
      : ` · 16–${new Date(end.getTime() - 1).getDate()}`;
  return {
    id: `${year}-${index + 1}-${interval}`,
    label: monthName + range,
    interval,
    start: start.getTime(),
    end: end.getTime(),
    limit,
    openingSpent: 0,
    allocations: [],
    seeded: false,
  };
}

const initialPeriods = BUDGET_PERIOD_SUMMARIES.map((seed, index) => ({
  ...makePeriod(new Date(2026, 4 - index, 1), 'mensual', seed.limit),
  label: seed.label,
  seeded: true,
  openingSpent: seed.spent,
  allocations: index === 0 ? BUDGETS : [],
}));
const historicalIds = new Set(TRANSACTIONS.map((transaction) => transaction.id));

export function summarizePeriod(period: Period, transactions: readonly Transaction[]) {
  let cents = Math.round(period.openingSpent * 100);
  const expenseByCategory = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.kind !== 'gasto' || tx.occurredAt < period.start || tx.occurredAt >= period.end)
      continue;
    // Demo monthly totals already include the seeded movements.
    if (period.seeded && historicalIds.has(tx.id)) continue;
    const amount = Math.round(-tx.amount * 100);
    cents += amount;
    if (tx.categoryId)
      expenseByCategory.set(tx.categoryId, (expenseByCategory.get(tx.categoryId) ?? 0) + amount);
  }
  const budgets = period.allocations.map((row) => {
    const spent =
      (Math.round(row.spent * 100) + (expenseByCategory.get(row.categoryId) ?? 0)) / 100;
    return { ...row, spent, percent: Math.round((100 * spent) / row.limit) };
  });
  return {
    monthLabel: period.label,
    spent: cents / 100,
    limit: period.limit,
    budgets,
    available: (Math.round(period.limit * 100) - cents) / 100,
    percent: Math.round(cents / period.limit),
  };
}

type CategoryDetails = Pick<Category, 'name' | 'description' | 'icon'>;

export function findCategoryByName(categories: readonly Category[], name: string) {
  const normalize = (value: string) => value.trim().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
  const normalizedName = normalize(name);
  return categories.find((item) => normalize(item.name) === normalizedName);
}

interface State {
  periods: Period[];
  selectedId: string;
  categories: readonly Category[];
  view: BudgetView;
  setView: (view: BudgetView) => void;
  selectPeriod: (id: string) => void;
  addPeriod: (month: Date, interval: Interval, limit: number) => string | undefined;
  editCategory: (id: CategoryId, details: CategoryDetails) => string | undefined;
  addCategory: (name: string, limit: number, icon?: Category['icon']) => string | undefined;
}

export const useBudgetsStore = create<State>((set, get) => ({
  periods: initialPeriods,
  selectedId: initialPeriods[0].id,
  categories: CATEGORIES,
  view: 'categorias',
  setView: (view) => set({ view }),
  selectPeriod: (selectedId) => set({ selectedId, view: 'resumen' }),
  addPeriod: (month, interval, limit) => {
    const period = makePeriod(month, interval, limit);
    if (get().periods.some((item) => item.id === period.id))
      return 'Ya existe un presupuesto para ese periodo.';
    set((state) => ({
      periods: [period, ...state.periods],
      selectedId: period.id,
      view: 'resumen',
    }));
  },
  editCategory: (id, details) => {
    const name = details.name.trim();
    if (!name) return 'Escribe un nombre para la categoría.';
    if (findCategoryByName(get().categories.filter((item) => item.id !== id), name)) {
      return 'Ya existe una categoría con ese nombre.';
    }
    set((state) => ({
      categories: state.categories.map((item) =>
        item.id === id ? { ...item, ...details, name, description: details.description.trim() } : item,
      ),
    }));
  },
  addCategory: (name, limit, icon = 'pricetag') => {
    if (!name.trim()) return 'Escribe un nombre para la categoría.';
    const { periods, selectedId, categories } = get();
    const period = periods.find((item) => item.id === selectedId)!;
    const existing = findCategoryByName(categories, name);
    const category: Category = existing ?? {
      id: `custom-${categories.length}`,
      name: name.trim(),
      icon,
      color: '#6366F1',
      description: '',
    };
    if (period.allocations.some((row) => row.categoryId === category.id))
      return 'Esta categoría ya tiene un límite en el periodo.';
    const row = { categoryId: category.id, spent: 0, limit, percent: 0 };
    set({
      categories: existing ? categories : [...categories, category],
      periods: periods.map((item) =>
        item.id === selectedId ? { ...item, allocations: [...item.allocations, row] } : item,
      ),
    });
  },
}));

export function useSelectedBudget() {
  const period = useBudgetsStore(
    (state) => state.periods.find((item) => item.id === state.selectedId)!,
  );
  const transactions = useTransactionsStore((state) => state.transactions);
  return summarizePeriod(period, transactions);
}
