import {
  ApiError,
  api_delete,
  api_get,
  api_post,
  api_put,
} from "@/lib/api-client";

export type CapitalEntryKind = "initial" | "addition";

export type CapitalEntry = {
  id: string;
  kind: CapitalEntryKind;
  amount: number;
  date: string;
  note?: string;
};

export type ExpensePurpose =
  | "products"
  | "ads"
  | "workers"
  | "shipping"
  | "packaging"
  | "equipment"
  | "rent_utilities"
  | "refund"
  | "other";

export type ExpenseEntry = {
  id: string;
  amount: number;
  purpose: ExpensePurpose;
  customPurposeNote?: string;
  note?: string;
  date: string;
};

export type Worker = {
  id: string;
  name: string;
  role?: string;
  phone?: string;
  defaultPaymentNote?: string;
  isActive: boolean;
};

export type WorkerPayment = {
  id: string;
  workerId: string;
  workerName: string;
  amount: number;
  date: string;
  note?: string;
};

export type AccountingLedgerEntryType =
  | "capital_in"
  | "expense_out"
  | "worker_payment_out"
  | "order_revenue_in"
  | "in_store_sale_in";

export type AccountingLedgerEntry = {
  id: string;
  type: AccountingLedgerEntryType;
  date: string;
  labelFr: string;
  labelAr: string;
  amount: number;
  direction: "in" | "out";
  relatedId?: string;
  runningBalance: number;
};

export type CashflowPoint = {
  date: string;
  moneyIn: number;
  moneyOut: number;
  balance: number;
};

export type AccountingOverview = {
  initialCapital: number;
  totalCapitalAdded: number;
  totalExpenses: number;
  totalWorkerPayments: number;
  grossSales: number;
  costOfGoodsSold: number;
  grossProfit: number;
  discountsGiven: number;
  shippingCollected: number;
  realizedRevenue: number;
  cashCollected: number;
  estimatedBalance: number;
};

export type AccountingResponse = {
  overview: AccountingOverview;
  cashflowPoints: CashflowPoint[];
  capitalEntries: CapitalEntry[];
  expenses: ExpenseEntry[];
  workers: Worker[];
  workerPayments: WorkerPayment[];
  ledger: AccountingLedgerEntry[];
};

export type WorkerPaymentTotal = {
  workerId: string;
  workerName: string;
  totalPaid: number;
};

export type AccountingSnapshot = AccountingResponse & {
  version: number;
  loadError?: string;
};

export type CapitalEntryInput = Omit<CapitalEntry, "id">;
export type ExpenseEntryInput = Omit<ExpenseEntry, "id">;
export type WorkerInput = Omit<Worker, "id">;
export type WorkerPaymentInput = Omit<WorkerPayment, "id" | "workerName">;

// ─── API types ────────────────────────────────────────────────────────────────

type ApiCapitalEntry = {
  id: number;
  kind: CapitalEntryKind;
  amount: number;
  date: string;
  note: string | null;
};

type ApiExpenseEntry = {
  id: number;
  amount: number;
  purpose: ExpensePurpose;
  custom_purpose_note: string | null;
  note: string | null;
  date: string;
};

type ApiWorker = {
  id: number;
  name: string;
  role: string | null;
  phone: string | null;
  default_payment_note: string | null;
  is_active: boolean;
};

type ApiWorkerPayment = {
  id: number;
  worker_id?: number;
  worker?: number;
  worker_name: string;
  amount: number;
  date: string;
  note: string | null;
};

type ApiLedgerEntry = {
  id: string;
  type: AccountingLedgerEntryType;
  date: string;
  label_fr?: string;
  label_ar?: string;
  labelFr?: string;
  labelAr?: string;
  amount: number;
  direction: "in" | "out";
  related_id?: string | null;
  relatedId?: string | null;
  running_balance?: number;
  runningBalance?: number;
};

type ApiCashflowPoint = {
  date: string;
  money_in?: number;
  money_out?: number;
  moneyIn?: number;
  moneyOut?: number;
  balance: number;
};

type ApiAccountingOverview = {
  initial_capital?: number;
  total_capital_added?: number;
  total_expenses?: number;
  total_worker_payments?: number;
  gross_sales?: number;
  cost_of_goods_sold?: number;
  gross_profit?: number;
  discounts_given?: number;
  shipping_collected?: number;
  realized_revenue?: number;
  cash_collected?: number;
  estimated_balance?: number;
  initialCapital?: number;
  totalCapitalAdded?: number;
  totalExpenses?: number;
  totalWorkerPayments?: number;
  grossSales?: number;
  costOfGoodsSold?: number;
  grossProfit?: number;
  discountsGiven?: number;
  shippingCollected?: number;
  realizedRevenue?: number;
  cashCollected?: number;
  estimatedBalance?: number;
};

type ApiAccountingResponse = {
  overview: ApiAccountingOverview;
  cashflow_points?: ApiCashflowPoint[];
  cashflowPoints?: ApiCashflowPoint[];
  capital_entries: ApiCapitalEntry[];
  expenses: ApiExpenseEntry[];
  workers: ApiWorker[];
  worker_payments?: ApiWorkerPayment[];
  workerPayments?: ApiWorkerPayment[];
  ledger: ApiLedgerEntry[];
  capitalEntries?: ApiCapitalEntry[];
};

// ─── Mapping ─────────────────────────────────────────────────────────────────

function mapCapital(c: ApiCapitalEntry): CapitalEntry {
  return {
    id: String(c.id),
    kind: c.kind,
    amount: c.amount,
    date: c.date,
    note: c.note || undefined,
  };
}

function mapExpense(e: ApiExpenseEntry): ExpenseEntry {
  return {
    id: String(e.id),
    amount: e.amount,
    purpose: e.purpose,
    customPurposeNote: e.custom_purpose_note || undefined,
    note: e.note || undefined,
    date: e.date,
  };
}

function mapWorker(w: ApiWorker): Worker {
  return {
    id: String(w.id),
    name: w.name,
    role: w.role || undefined,
    phone: w.phone || undefined,
    defaultPaymentNote: w.default_payment_note || undefined,
    isActive: w.is_active,
  };
}

function mapWorkerPayment(p: ApiWorkerPayment): WorkerPayment {
  return {
    id: String(p.id),
    workerId: String(p.worker_id ?? p.worker ?? ""),
    workerName: p.worker_name,
    amount: p.amount,
    date: p.date,
    note: p.note || undefined,
  };
}

function mapLedgerEntry(e: ApiLedgerEntry): AccountingLedgerEntry {
  return {
    id: String(e.id),
    type: e.type,
    date: e.date,
    labelFr: e.label_fr ?? e.labelFr ?? "",
    labelAr: e.label_ar ?? e.labelAr ?? "",
    amount: e.amount,
    direction: e.direction,
    relatedId: e.related_id ?? e.relatedId ?? undefined,
    runningBalance: e.running_balance ?? e.runningBalance ?? 0,
  };
}

function mapAccounting(data: ApiAccountingResponse): AccountingResponse {
  const overview = data.overview;
  const cashflowPoints = data.cashflow_points ?? data.cashflowPoints ?? [];
  const capitalEntries = data.capital_entries ?? data.capitalEntries ?? [];
  const workerPayments = data.worker_payments ?? data.workerPayments ?? [];

  return {
    overview: {
      initialCapital: overview.initial_capital ?? overview.initialCapital ?? 0,
      totalCapitalAdded:
        overview.total_capital_added ?? overview.totalCapitalAdded ?? 0,
      totalExpenses: overview.total_expenses ?? overview.totalExpenses ?? 0,
      totalWorkerPayments:
        overview.total_worker_payments ?? overview.totalWorkerPayments ?? 0,
      grossSales: overview.gross_sales ?? overview.grossSales ?? 0,
      costOfGoodsSold:
        overview.cost_of_goods_sold ?? overview.costOfGoodsSold ?? 0,
      grossProfit: overview.gross_profit ?? overview.grossProfit ?? 0,
      discountsGiven:
        overview.discounts_given ?? overview.discountsGiven ?? 0,
      shippingCollected:
        overview.shipping_collected ?? overview.shippingCollected ?? 0,
      realizedRevenue:
        overview.realized_revenue ?? overview.realizedRevenue ?? 0,
      cashCollected:
        overview.cash_collected ?? overview.cashCollected ?? 0,
      estimatedBalance:
        overview.estimated_balance ?? overview.estimatedBalance ?? 0,
    },
    cashflowPoints: cashflowPoints.map((p) => ({
      date: p.date,
      moneyIn: p.money_in ?? p.moneyIn ?? 0,
      moneyOut: p.money_out ?? p.moneyOut ?? 0,
      balance: p.balance,
    })),
    capitalEntries: capitalEntries.map(mapCapital),
    expenses: data.expenses.map(mapExpense),
    workers: data.workers.map(mapWorker),
    workerPayments: workerPayments.map(mapWorkerPayment),
    ledger: data.ledger.map(mapLedgerEntry),
  };
}

function toAccountingError(error: unknown): Error {
  if (error instanceof ApiError) {
    const body = error.body;
    if (body && typeof body === "object") {
      const detailValue = "detail" in body ? body.detail : "";
      if (typeof detailValue === "string" && detailValue) {
        return new Error(detailValue);
      }
      if (Array.isArray(detailValue) && typeof detailValue[0] === "string") {
        return new Error(detailValue[0]);
      }
      const customPurpose =
        "custom_purpose_note" in body ? body.custom_purpose_note : null;
      if (Array.isArray(customPurpose) && customPurpose.length > 0) {
        return new Error("expense-purpose-note-required");
      }
    }
  }

  if (error instanceof Error) {
    return error;
  }

  return new Error("accounting-request-failed");
}

// ─── Snapshot / subscribe ─────────────────────────────────────────────────────

const emptyOverview: AccountingOverview = {
  initialCapital: 0,
  totalCapitalAdded: 0,
  totalExpenses: 0,
  totalWorkerPayments: 0,
  grossSales: 0,
  costOfGoodsSold: 0,
  grossProfit: 0,
  discountsGiven: 0,
  shippingCollected: 0,
  realizedRevenue: 0,
  cashCollected: 0,
  estimatedBalance: 0,
};

let snapshotCache: AccountingSnapshot = {
  version: 0,
  overview: emptyOverview,
  cashflowPoints: [],
  capitalEntries: [],
  expenses: [],
  workers: [],
  workerPayments: [],
  ledger: [],
  loadError: undefined,
};

const listeners = new Set<() => void>();
let initialized = false;
let loading = false;

function emit() {
  listeners.forEach((l) => l());
}

async function refresh() {
  if (loading) return;
  loading = true;
  try {
    const data = await api_get<ApiAccountingResponse>("/admin/accounting/");
    snapshotCache = {
      version: snapshotCache.version + 1,
      ...mapAccounting(data),
      loadError: undefined,
    };
    initialized = true;
    emit();
  } catch (error) {
    initialized = true;
    snapshotCache = {
      ...snapshotCache,
      version: snapshotCache.version + 1,
      loadError: toAccountingError(error).message,
    };
    emit();
  } finally {
    loading = false;
  }
}

export function subscribeAdminAccounting(listener: () => void) {
  listeners.add(listener);
  if (!initialized) refresh();
  return () => listeners.delete(listener);
}

export function refreshAdminAccountingSnapshot() {
  return refresh();
}

export function getAdminAccountingSnapshot(): AccountingSnapshot {
  if (!initialized) refresh();
  return snapshotCache;
}

export async function getAccountingData(): Promise<AccountingSnapshot> {
  await refresh();
  return snapshotCache;
}

export function resetAdminAccountingMockState() {
  initialized = false;
  loading = false;
  snapshotCache = {
    version: 0,
    overview: emptyOverview,
    cashflowPoints: [],
    capitalEntries: [],
    expenses: [],
    workers: [],
    workerPayments: [],
    ledger: [],
    loadError: undefined,
  };
  emit();
}

// ─── Pure helpers ─────────────────────────────────────────────────────────────

export function getWorkerPaymentTotals(
  workers: Worker[],
  payments: WorkerPayment[],
): WorkerPaymentTotal[] {
  return workers.map((worker) => {
    const total = payments
      .filter((p) => p.workerId === worker.id)
      .reduce((sum, p) => sum + p.amount, 0);
    return { workerId: worker.id, workerName: worker.name, totalPaid: total };
  });
}

// ─── Capital CRUD ─────────────────────────────────────────────────────────────

export async function createCapitalEntry(
  input: CapitalEntryInput,
): Promise<CapitalEntry> {
  try {
    const data = await api_post<ApiCapitalEntry>("/admin/capital/", {
      kind: input.kind,
      amount: input.amount,
      date: input.date,
      note: input.note || null,
    });
    await refresh();
    return mapCapital(data);
  } catch (error) {
    throw toAccountingError(error);
  }
}

export async function updateCapitalEntry(
  id: string,
  input: CapitalEntryInput,
): Promise<CapitalEntry> {
  try {
    const data = await api_put<ApiCapitalEntry>(`/admin/capital/${id}/`, {
      kind: input.kind,
      amount: input.amount,
      date: input.date,
      note: input.note || null,
    });
    await refresh();
    return mapCapital(data);
  } catch (error) {
    throw toAccountingError(error);
  }
}

export async function deleteCapitalEntry(id: string): Promise<void> {
  try {
    await api_delete(`/admin/capital/${id}/`);
    await refresh();
  } catch (error) {
    throw toAccountingError(error);
  }
}

// ─── Expense CRUD ─────────────────────────────────────────────────────────────

export async function createExpenseEntry(
  input: ExpenseEntryInput,
): Promise<ExpenseEntry> {
  try {
    const data = await api_post<ApiExpenseEntry>("/admin/expenses/", {
      amount: input.amount,
      purpose: input.purpose,
      custom_purpose_note: input.customPurposeNote || "",
      note: input.note || null,
      date: input.date,
    });
    await refresh();
    return mapExpense(data);
  } catch (error) {
    throw toAccountingError(error);
  }
}

export async function updateExpenseEntry(
  id: string,
  input: ExpenseEntryInput,
): Promise<ExpenseEntry> {
  try {
    const data = await api_put<ApiExpenseEntry>(`/admin/expenses/${id}/`, {
      amount: input.amount,
      purpose: input.purpose,
      custom_purpose_note: input.customPurposeNote || "",
      note: input.note || null,
      date: input.date,
    });
    await refresh();
    return mapExpense(data);
  } catch (error) {
    throw toAccountingError(error);
  }
}

export async function deleteExpenseEntry(id: string): Promise<void> {
  try {
    await api_delete(`/admin/expenses/${id}/`);
    await refresh();
  } catch (error) {
    throw toAccountingError(error);
  }
}

// ─── Worker CRUD ──────────────────────────────────────────────────────────────

export async function createWorker(input: WorkerInput): Promise<Worker> {
  try {
    const data = await api_post<ApiWorker>("/admin/workers/", {
      name: input.name,
      role: input.role || null,
      phone: input.phone || null,
      default_payment_note: input.defaultPaymentNote || null,
      is_active: input.isActive,
    });
    await refresh();
    return mapWorker(data);
  } catch (error) {
    throw toAccountingError(error);
  }
}

export async function updateWorker(
  id: string,
  input: WorkerInput,
): Promise<Worker> {
  try {
    const data = await api_put<ApiWorker>(`/admin/workers/${id}/`, {
      name: input.name,
      role: input.role || null,
      phone: input.phone || null,
      default_payment_note: input.defaultPaymentNote || null,
      is_active: input.isActive,
    });
    await refresh();
    return mapWorker(data);
  } catch (error) {
    throw toAccountingError(error);
  }
}

export async function deleteWorker(id: string): Promise<void> {
  try {
    await api_delete(`/admin/workers/${id}/`);
    await refresh();
  } catch (error) {
    throw toAccountingError(error);
  }
}

// ─── Worker Payment CRUD ──────────────────────────────────────────────────────

export async function createWorkerPayment(
  input: WorkerPaymentInput,
): Promise<WorkerPayment> {
  try {
    const data = await api_post<ApiWorkerPayment>("/admin/worker-payments/", {
      worker_id: Number(input.workerId),
      amount: input.amount,
      date: input.date,
      note: input.note || null,
    });
    await refresh();
    return mapWorkerPayment(data);
  } catch (error) {
    throw toAccountingError(error);
  }
}

export async function updateWorkerPayment(
  id: string,
  input: WorkerPaymentInput,
): Promise<WorkerPayment> {
  try {
    const data = await api_put<ApiWorkerPayment>(
      `/admin/worker-payments/${id}/`,
      {
        worker_id: Number(input.workerId),
        amount: input.amount,
        date: input.date,
        note: input.note || null,
      },
    );
    await refresh();
    return mapWorkerPayment(data);
  } catch (error) {
    throw toAccountingError(error);
  }
}

export async function deleteWorkerPayment(id: string): Promise<void> {
  try {
    await api_delete(`/admin/worker-payments/${id}/`);
    await refresh();
  } catch (error) {
    throw toAccountingError(error);
  }
}

// ─── Constants and helpers ────────────────────────────────────────────────────

export const expensePurposeOptions: ExpensePurpose[] = [
  "products",
  "ads",
  "workers",
  "shipping",
  "packaging",
  "equipment",
  "rent_utilities",
  "refund",
  "other",
];

export function getWorkerPaymentTotalsFromSnapshot(
  snapshot: AccountingSnapshot,
): WorkerPaymentTotal[] {
  return getWorkerPaymentTotals(snapshot.workers, snapshot.workerPayments);
}

export function getEstimatedBalance(overview: AccountingOverview): number {
  return overview.estimatedBalance;
}
