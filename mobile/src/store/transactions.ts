// Transaction queries and session-local filters.
import { create } from 'zustand';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import {
  TRANSACTION_KINDS,
  type CategoryId,
  type Transaction,
  type TransactionKind,
} from '../data/models';
import { formatTimestampLabel } from '../lib/format';
import type { IconName } from '../lib/icons';

export const FILTER_TABS = {
  ALL: 'todos',
  EXPENSES: 'gastos',
  INCOME: 'ingresos',
} as const;

export type FilterTab = (typeof FILTER_TABS)[keyof typeof FILTER_TABS];

export interface Account {
  id: string;
  name: string;
  openingBalance: number;
  balance?: number;
}

export function accountBalance(account: Account, transactions: readonly Transaction[]) {
  if (account.balance !== undefined) return account.balance;
  return (
    transactions.reduce(
      (balance, transaction) =>
        balance + (transaction.accountId === account.id ? Math.round(transaction.amount * 100) : 0),
      Math.round(account.openingBalance * 100),
    ) / 100
  );
}

export interface NewTransactionInput {
  operationId: string;
  accountId: string;
  notes?: string;
  incomeCategory?: string;
  name: string;
  paymentMethod: PaymentMethod;
  /** Absolute amount; the sign is derived from `kind`. */
  amount: number;
  kind: TransactionKind;
  categoryId: CategoryId | null;
  icon?: IconName;
  color?: string;
  /** Picked date/time for the movement; defaults to now. */
  scheduledAt?: Date;
}

export interface TransactionTotals {
  income: number;
  /** Absolute value of the expenses sum. */
  expense: number;
  net: number;
  count: number;
}

export interface TransactionsState {
  accounts: Account[];
  addAccount: (name: string, openingBalance: number) => Promise<void>;
  accountsStatus: 'pending' | 'error' | 'success';
  retryAccounts: () => void;
  updateAccount: (id: string, name: string, openingBalance: number) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  transactions: Transaction[];
  filterTab: FilterTab;
  search: string;
  categoryFilter: CategoryId | null;
  setFilterTab: (filterTab: FilterTab) => void;
  setSearch: (search: string) => void;
  setCategoryFilter: (categoryFilter: CategoryId | null) => void;
  addTransaction: (input: NewTransactionInput, id?: string) => Promise<void>;
}

export const PAYMENT_METHODS = {
  efectivo: 'Efectivo',
  debito: 'Tarjeta de débito',
  credito: 'Tarjeta de crédito',
  transferencia: 'Transferencia',
};
export type PaymentMethod = keyof typeof PAYMENT_METHODS;

type Movement = Pick<Transaction, 'id' | 'accountId' | 'categoryId' | 'name' | 'kind' | 'notes' | 'incomeCategory'> & {
  amountCents: number;
  occurredAt: string;
  paymentMethod: PaymentMethod;
};

async function loadMovements() {
  const movements: Transaction[] = [];
  for (let offset = 0; ; offset += 100) {
    const page = await api<Movement[]>(`/transactions?limit=100&offset=${offset}`);
    movements.push(...page.map((row): Transaction => ({
      ...row,
      amount: row.amountCents / 100,
      occurredAt: Date.parse(row.occurredAt),
      dateLabel: formatTimestampLabel(new Date(row.occurredAt)),
      subtitle: PAYMENT_METHODS[row.paymentMethod],
      icon: row.kind === 'gasto' ? 'grid' : 'cash-outline',
      color: row.kind === 'gasto' ? '#94A3B8' : '#2563EB',
    })));
    if (page.length < 100) return movements;
  }
}

/** Strips accents and lowercases so "súper" matches "super". */
function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

type Filters = Pick<TransactionsState,
  'filterTab' | 'search' | 'categoryFilter' | 'setFilterTab' | 'setSearch' | 'setCategoryFilter'>;
const useFilters = create<Filters>((set) => ({
  filterTab: FILTER_TABS.ALL,
  search: '',
  categoryFilter: null,
  setFilterTab: (filterTab) => set({ filterTab }),
  setSearch: (search) => set({ search }),
  setCategoryFilter: (categoryFilter) => set({ categoryFilter }),
}));

const emptyAccounts: Account[] = [];
const emptyTransactions: Transaction[] = [];

export function useTransactionsStore(): TransactionsState;
export function useTransactionsStore<T>(select: (state: TransactionsState) => T): T;
export function useTransactionsStore<T>(select?: (state: TransactionsState) => T) {
  const client = useQueryClient();
  const filters = useFilters();
  const transactions = useQuery({ queryKey: ['transactions'], queryFn: loadMovements });
  const accounts = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => (await api<{ id: string; name: string; openingCents: number; balanceCents: number }[]>('/accounts'))
      .map(({ id, name, openingCents, balanceCents }) => ({ id, name, openingBalance: openingCents / 100, balance: balanceCents / 100 })),
  });
  const refresh = () => Promise.all(['transactions', 'accounts', 'budgets', 'reports'].map((key) =>
    client.invalidateQueries({ queryKey: [key] })));
  const state: TransactionsState = {
    ...filters,
    accounts: accounts.data ?? emptyAccounts,
    transactions: transactions.data ?? emptyTransactions,
    accountsStatus: accounts.status,
    retryAccounts: () => { void accounts.refetch(); },
    updateAccount: async (id, name, openingBalance) => {
      await api('/accounts/' + id, 'PUT', { name, openingCents: Math.round(openingBalance * 100) });
      await refresh();
    },
    deleteAccount: async (id) => {
      await api('/accounts/' + id, 'DELETE');
      await refresh();
    },
    deleteTransaction: async (id) => {
      await api('/transactions/' + id, 'DELETE');
      await refresh();
    },
    addAccount: async (name, openingBalance) => {
      await api('/accounts', 'POST', { name, openingCents: Math.round(openingBalance * 100) });
      await refresh();
    },
    addTransaction: async ({ amount, scheduledAt, icon, color, operationId, ...input }, id) => {
      await api(id ? '/transactions/' + id : '/transactions', id ? 'PUT' : 'POST', { ...input, ...(id ? {} : { operationId }), amountCents: Math.round(amount * 100), occurredAt: (scheduledAt ?? new Date()).toISOString() });
      await refresh();
    },
  };
  return select ? select(state) : state;
}

/**
 * Filter inputs accepted by selectVisibleTransactions. Components subscribe
 * to these fields individually (zustand v5: never pass a selector that builds
 * a new array straight into the hook) and derive the list with useMemo.
 */
export type TransactionFilters = Pick<
  TransactionsState,
  'transactions' | 'filterTab' | 'search' | 'categoryFilter'
>;

/** Transactions visible after applying tab, category and search filters. */
export function selectVisibleTransactions(state: TransactionFilters): Transaction[] {
  const { transactions, filterTab, search, categoryFilter } = state;
  const normalizedSearch = normalizeText(search);

  return transactions.filter((transaction) => {
    if (filterTab === FILTER_TABS.EXPENSES && transaction.kind !== TRANSACTION_KINDS.EXPENSE) {
      return false;
    }
    if (filterTab === FILTER_TABS.INCOME && transaction.kind !== TRANSACTION_KINDS.INCOME) {
      return false;
    }
    if (categoryFilter !== null && transaction.categoryId !== categoryFilter) {
      return false;
    }
    if (normalizedSearch.length > 0) {
      const haystack = normalizeText(`${transaction.name} ${transaction.subtitle}`);
      if (!haystack.includes(normalizedSearch)) {
        return false;
      }
    }
    return true;
  });
}

/** Income / expense / net totals over a transaction list. */
export function computeTotals(transactions: ReadonlyArray<Transaction>): TransactionTotals {
  let income = 0;
  let expense = 0;
  for (const transaction of transactions) {
    if (transaction.amount >= 0) {
      income += transaction.amount;
    } else {
      expense += -transaction.amount;
    }
  }
  return { income, expense, net: income - expense, count: transactions.length };
}
