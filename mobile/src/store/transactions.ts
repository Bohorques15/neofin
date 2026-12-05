// Transactions store. Seeds from the mock; no persistence, no network.
import { create } from 'zustand';
import {
  TRANSACTIONS,
  TRANSACTION_KINDS,
  type CategoryId,
  type Transaction,
  type TransactionKind,
} from '../data/mock';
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
}

export function accountBalance(account: Account, transactions: readonly Transaction[]) {
  return (
    transactions.reduce(
      (balance, transaction) =>
        balance + (transaction.accountId === account.id ? Math.round(transaction.amount * 100) : 0),
      Math.round(account.openingBalance * 100),
    ) / 100
  );
}

export interface NewTransactionInput {
  accountId: string;
  notes?: string;
  incomeCategory?: string;
  name: string;
  subtitle: string;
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
  addAccount: (name: string, openingBalance: number) => void;
  transactions: Transaction[];
  filterTab: FilterTab;
  search: string;
  categoryFilter: CategoryId | null;
  setFilterTab: (filterTab: FilterTab) => void;
  setSearch: (search: string) => void;
  setCategoryFilter: (categoryFilter: CategoryId | null) => void;
  addTransaction: (input: NewTransactionInput) => void;
}

let idCounter = 0;

function generateTransactionId(): string {
  idCounter += 1;
  return `tx-new-${Date.now().toString(36)}-${idCounter}`;
}

function buildTransaction(input: NewTransactionInput): Transaction {
  const date = input.scheduledAt ?? new Date();
  const magnitude = Math.abs(input.amount);
  const isExpense = input.kind === TRANSACTION_KINDS.EXPENSE;
  return {
    id: generateTransactionId(),
    name: input.name,
    subtitle: input.subtitle,
    amount: isExpense ? -magnitude : magnitude,
    kind: input.kind,
    dateLabel: formatTimestampLabel(date),
    occurredAt: date.getTime(),
    accountId: input.accountId,
    notes: input.notes?.trim(),
    incomeCategory: input.incomeCategory,
    categoryId: isExpense ? input.categoryId : null,
    icon: input.icon ?? (isExpense ? 'grid' : 'cash-outline'),
    color: input.color ?? (isExpense ? '#94A3B8' : '#2563EB'),
  };
}

/** Strips accents and lowercases so "súper" matches "super". */
function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export const useTransactionsStore = create<TransactionsState>()((set) => ({
  accounts: [{ id: 'bbva', name: 'Cuenta Nómina BBVA', openingBalance: 18450 }],
  addAccount: (name, openingBalance) =>
    set((state) => ({
      accounts: [
        ...state.accounts,
        { id: `account-${state.accounts.length + 1}`, name: name.trim(), openingBalance },
      ],
    })),
  transactions: [...TRANSACTIONS],
  filterTab: FILTER_TABS.ALL,
  search: '',
  categoryFilter: null,
  setFilterTab: (filterTab) => set({ filterTab }),
  setSearch: (search) => set({ search }),
  setCategoryFilter: (categoryFilter) => set({ categoryFilter }),
  addTransaction: (input) =>
    set((state) => ({
      transactions: [buildTransaction(input), ...state.transactions],
    })),
}));

// ---------------------------------------------------------------------------
// Selectors (plain exported functions, zustand v5 style)
// ---------------------------------------------------------------------------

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
