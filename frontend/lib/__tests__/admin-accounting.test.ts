import {
  createCapitalEntry,
  createExpenseEntry,
  createWorker,
  createWorkerPayment,
  getAccountingData,
  getAdminAccountingSnapshot,
  resetAdminAccountingMockState,
  updateWorker
} from '@/lib/admin-accounting';
import { resetAdminOrdersMockState } from '@/lib/admin-orders';

describe('admin accounting service', () => {
  beforeEach(() => {
    resetAdminOrdersMockState();
    resetAdminAccountingMockState();
  });

  it('builds overview and ledger from current accounting and realized order data', async () => {
    const data = await getAccountingData();

    expect(data.overview.initialCapital).toBeGreaterThan(0);
    expect(data.overview.realizedRevenue).toBeGreaterThan(0);
    expect(data.ledger.length).toBeGreaterThan(0);
    expect(data.cashflowPoints.length).toBeGreaterThan(0);
  });

  it('includes added capital in the balance estimate', async () => {
    const before = getAdminAccountingSnapshot().overview.estimatedBalance;

    await createCapitalEntry({
      kind: 'addition',
      amount: 50000,
      date: '2026-03-13',
      note: 'Apport test'
    });

    const after = getAdminAccountingSnapshot().overview.estimatedBalance;
    expect(after).toBe(before + 50000);
  });

  it('requires a custom reason when expense purpose is other', async () => {
    await expect(
      createExpenseEntry({
        amount: 3000,
        purpose: 'other',
        date: '2026-03-13'
      })
    ).rejects.toThrow('expense-purpose-note-required');
  });

  it('keeps worker payment names in sync when a worker is renamed', async () => {
    const worker = await createWorker({
      name: 'Katia',
      role: 'Essayage',
      phone: '',
      defaultPaymentNote: '',
      isActive: true
    });

    const payment = await createWorkerPayment({
      workerId: worker!.id,
      amount: 4500,
      date: '2026-03-13',
      note: 'Test'
    });

    await updateWorker(worker!.id, {
      name: 'Katia B.',
      role: 'Essayage',
      phone: '',
      defaultPaymentNote: '',
      isActive: true
    });

    const updated = getAdminAccountingSnapshot().workerPayments.find((entry) => entry.id === payment!.id);
    expect(updated?.workerName).toBe('Katia B.');
  });
});
