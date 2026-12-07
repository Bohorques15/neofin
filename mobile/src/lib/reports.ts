import { useQuery } from '@tanstack/react-query';
import { api } from './api';

interface Totals {
  incomeCents: number;
  expenseCents: number;
  incomeCount: number;
  expenseCount: number;
  count: number;
}
interface Segment { key: string; expenseCents: number }
export interface Report {
  month: string;
  current: Totals;
  previous: Totals;
  categories: Segment[];
  methods: Segment[];
  trend: { month: string; expenseCents: number }[];
  topExpenses: { id: string; name: string; expenseCents: number }[];
  compliance: { month: string; limitCents: number; expenseCents: number }[];
}

export function useReport() {
  return useQuery({ queryKey: ['reports'], queryFn: () => api<Report>('/reports') });
}

export function monthLabel(month: string, short = false) {
  return new Date(month + '-01T12:00:00').toLocaleDateString('es-MX', {
    month: short ? 'short' : 'long', ...(short ? {} : { year: 'numeric' }),
  });
}
export function changeLabel(current: number, previous: number) {
  if (!previous) return 'Sin base de comparación';
  const change = Math.round(100 * (current - previous) / Math.abs(previous));
  return `${change > 0 ? '+' : ''}${change}% vs. mes anterior`;
}
