BEGIN;

CREATE TABLE IF NOT EXISTS wallets (
  owner text PRIMARY KEY,
  timezone text NOT NULL
);

CREATE TABLE IF NOT EXISTS accounts (
  owner text NOT NULL REFERENCES wallets(owner),
  id text NOT NULL DEFAULT (new_id()),
  name text NOT NULL CHECK (trim(name) <> ''),
  opening_cents integer NOT NULL,
  PRIMARY KEY (owner, id)
);

CREATE TABLE IF NOT EXISTS categories (
  owner text NOT NULL REFERENCES wallets(owner),
  id text NOT NULL DEFAULT (new_id()),
  name text NOT NULL CHECK (trim(name) <> ''),
  normalized_name text NOT NULL CHECK (normalized_name <> ''),
  description text NOT NULL DEFAULT '',
  icon text NOT NULL,
  color text NOT NULL CHECK (length(color) = 7 AND substr(color, 1, 1) = '#'),
  PRIMARY KEY (owner, id),
  UNIQUE (owner, normalized_name)
);

CREATE TABLE IF NOT EXISTS movements (
  owner text NOT NULL,
  id text NOT NULL DEFAULT (new_id()),
  operation_id text NOT NULL,
  account_id text NOT NULL,
  category_id text,
  income_category text,
  name text NOT NULL CHECK (trim(name) <> ''),
  notes text,
  kind text NOT NULL CHECK (kind IN ('gasto', 'ingreso')),
  amount_cents integer NOT NULL,
  occurred_at text NOT NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('efectivo', 'debito', 'credito', 'transferencia')),
  PRIMARY KEY (owner, id),
  UNIQUE (owner, operation_id),
  FOREIGN KEY (owner, account_id) REFERENCES accounts(owner, id),
  FOREIGN KEY (owner, category_id) REFERENCES categories(owner, id),
  CHECK (
    (kind = 'gasto' AND amount_cents < 0 AND income_category IS NULL)
    OR (kind = 'ingreso' AND amount_cents > 0 AND category_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS movements_by_date ON movements (owner, occurred_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS movements_by_account ON movements (owner, account_id);

CREATE TABLE IF NOT EXISTS budgets (
  owner text NOT NULL REFERENCES wallets(owner),
  id text NOT NULL DEFAULT (new_id()),
  month text NOT NULL CHECK (substr(month, 9, 2) = '01'),
  period text NOT NULL CHECK (period IN ('mensual', 'primera', 'segunda')),
  limit_cents integer NOT NULL CHECK (limit_cents > 0),
  PRIMARY KEY (owner, id),
  UNIQUE (owner, month, period)
);

CREATE TABLE IF NOT EXISTS allocations (
  owner text NOT NULL,
  budget_id text NOT NULL,
  category_id text NOT NULL,
  limit_cents integer NOT NULL CHECK (limit_cents > 0),
  PRIMARY KEY (owner, budget_id, category_id),
  FOREIGN KEY (owner, budget_id) REFERENCES budgets(owner, id),
  FOREIGN KEY (owner, category_id) REFERENCES categories(owner, id)
);
COMMIT;
