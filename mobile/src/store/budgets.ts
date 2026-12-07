import { create } from 'zustand';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useCategories } from '../lib/categories';
import type { Budget, Category, CategoryId } from '../data/models';

export const BUDGET_VIEWS = { RESUMEN: 'resumen', CATEGORIES: 'categorias', PERIODS: 'periodos' } as const;
export type BudgetView = (typeof BUDGET_VIEWS)[keyof typeof BUDGET_VIEWS];
export type Interval = 'mensual' | 'primera' | 'segunda';

interface BudgetResponse {
  id: string;
  month: string;
  interval: Interval;
  limitCents: number;
  spentCents: number;
  availableCents: number;
  allocations: { categoryId: CategoryId; spentCents: number; limitCents: number }[];
}
function toPeriod(row: BudgetResponse) {
  const start = new Date(row.month + '-01T00:00:00').getTime();
  const label = new Date(start).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  return {
    id: row.id, interval: row.interval, start,
    label: label + (row.interval === 'primera' ? ' · 1ª quincena' : row.interval === 'segunda' ? ' · 2ª quincena' : ''),
    spent: row.spentCents / 100, limit: row.limitCents / 100, available: row.availableCents / 100,
    percent: Math.round(100 * row.spentCents / row.limitCents),
    allocations: row.allocations.map((item): Budget => ({
      categoryId: item.categoryId, spent: item.spentCents / 100, limit: item.limitCents / 100,
      percent: Math.round(100 * item.spentCents / item.limitCents),
    })),
  };
}
const useBudgetView = create<{
  view: BudgetView;
  selectedId: string;
  setView: (view: BudgetView) => void;
  selectPeriod: (id: string) => void;
}>((set) => ({
  view: 'categorias', selectedId: '',
  setView: (view) => set({ view }),
  selectPeriod: (selectedId) => set({ selectedId, view: 'resumen' }),
}));

export function findCategoryByName(categories: readonly Category[], name: string) {
  const normalize = (text: string) => text.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
  return categories.find((item) => normalize(item.name) === normalize(name));
}

function useBudgetData() {
  const ui = useBudgetView();
  const client = useQueryClient();
  const categories = useCategories();
  const budgets = useQuery({
    queryKey: ['budgets'],
    queryFn: async () => (await api<BudgetResponse[]>('/budgets')).map(toPeriod),
  });
  const periods = budgets.data ?? [];
  const selectedId = periods.some((period) => period.id === ui.selectedId) ? ui.selectedId : periods[0]?.id ?? '';
  const refresh = (...keys: string[]) => Promise.all(keys.map((key) => client.invalidateQueries({ queryKey: [key] })));
  return {
    ...ui, selectedId, periods, categories: categories.data ?? [],
    isLoading: budgets.isPending || categories.isPending,
    isError: budgets.isError || categories.isError,
    retry: () => Promise.all([budgets.refetch(), categories.refetch()]),
    async addPeriod(month: Date, interval: Interval, limit: number) {
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
      const result = await api<{ id: string }>('/budgets', 'POST', { month: key, interval, limitCents: Math.round(limit * 100) });
      await refresh('budgets', 'reports');
      ui.selectPeriod(result.id);
    },
    async addCategory(name: string, limit: number, icon: Category['icon']) {
      const existing = findCategoryByName(categories.data ?? [], name);
      await api(`/budgets/${selectedId}/allocations`, 'POST', {
        ...(existing ? { categoryId: existing.id } : { name, icon }), limitCents: Math.round(limit * 100),
      });
      await refresh('budgets', 'categories');
    },
    async createCategory(details: Pick<Category, 'name' | 'description' | 'icon'>) {
      await api('/categories', 'POST', details);
      await refresh('categories');
    },
    async editCategory(id: string, details: Pick<Category, 'name' | 'description' | 'icon'>) {
      await api(`/categories/${id}`, 'PATCH', details);
      await refresh('categories');
    },
  };
}

type BudgetState = ReturnType<typeof useBudgetData>;
export function useBudgetsStore(): BudgetState;
export function useBudgetsStore<T>(select: (state: BudgetState) => T): T;
export function useBudgetsStore<T>(select?: (state: BudgetState) => T) {
  const state = useBudgetData();
  return select ? select(state) : state;
}

export function useSelectedBudget() {
  const { periods, selectedId } = useBudgetData();
  const period = periods.find((item) => item.id === selectedId);
  return period ? { ...period, monthLabel: period.label, budgets: period.allocations }
    : { monthLabel: 'Sin presupuesto', spent: 0, limit: 0, available: 0, percent: 0, budgets: [] };
}
