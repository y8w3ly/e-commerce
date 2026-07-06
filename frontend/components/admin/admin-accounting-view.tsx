'use client';

import { useEffect, useState, useSyncExternalStore, useTransition } from 'react';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { StatCard } from '@/components/ui/stat-card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  createCapitalEntry, createExpenseEntry, createWorker, createWorkerPayment,
  deleteCapitalEntry, deleteExpenseEntry, deleteWorker, deleteWorkerPayment,
  expensePurposeOptions, getAdminAccountingSnapshot, getEstimatedBalance,
  refreshAdminAccountingSnapshot,
  getWorkerPaymentTotalsFromSnapshot, subscribeAdminAccounting,
  updateCapitalEntry, updateExpenseEntry, updateWorker, updateWorkerPayment,
  type AccountingLedgerEntry, type CapitalEntry, type CapitalEntryInput,
  type CapitalEntryKind, type ExpenseEntry, type ExpenseEntryInput,
  type ExpensePurpose, type Worker, type WorkerInput,
  type WorkerPayment, type WorkerPaymentInput
} from '@/lib/admin-accounting';
import { useLocaleStore } from '@/lib/stores/locale-store';
import { cn, formatCurrency, getDirection } from '@/lib/utils';
import type { Locale } from '@/lib/types';

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-DZ' : 'fr-DZ').format(n);
}

function fmtDate(v: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-DZ' : 'fr-DZ', {
    day: '2-digit', month: 'short', year: 'numeric'
  }).format(new Date(v));
}

function getAccountingActionErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'Erreur';
  }

  switch (error.message) {
    case 'expense-purpose-note-required':
      return 'Ajoutez une precision pour la categorie Autre.';
    case 'worker-has-payments':
      return 'Cet employe a deja des paiements. Desactivez-le au lieu de le supprimer.';
    case 'accounting-request-failed':
      return 'La requete comptable a echoue.';
    default:
      return error.message || 'Erreur';
  }
}

const PURPOSE_LABEL: Record<ExpensePurpose, string> = {
  products: 'Marchandises', ads: 'Publicité', workers: 'Personnel',
  shipping: 'Livraison', packaging: 'Emballage', equipment: 'Équipement',
  rent_utilities: 'Loyer / Charges', refund: 'Remboursement', other: 'Autre',
};

const LEDGER_VARIANT: Record<AccountingLedgerEntry['type'], BadgeProps['variant']> = {
  capital_in: 'paid', order_revenue_in: 'paid', in_store_sale_in: 'online',
  expense_out: 'unpaid', worker_payment_out: 'instore',
};

const LEDGER_LABEL: Record<AccountingLedgerEntry['type'], string> = {
  capital_in: 'Capital', order_revenue_in: 'Vente web', in_store_sale_in: 'Vente boutique',
  expense_out: 'Dépense', worker_payment_out: 'Paiement employé',
};

function RowActions({ onEdit, onDelete, disabled }: { onEdit: () => void; onDelete: () => void; disabled?: boolean }) {
  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" disabled={disabled} onClick={onEdit}>
        <Pencil className="h-3.5 w-3.5" />
      </Button>
      <Button variant="ghost" size="icon" disabled={disabled} onClick={onDelete}>
        <Trash2 className="h-3.5 w-3.5 text-red-500" />
      </Button>
    </div>
  );
}

function DeleteDialog({
  open, onClose, onConfirm, isPending
}: { open: boolean; onClose: () => void; onConfirm: () => void; isPending: boolean }) {
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Supprimer ?</DialogTitle></DialogHeader>
        <p className="text-sm text-charcoal/60">Cette action est irréversible.</p>
        <DialogFooter>
          <DialogClose asChild><Button variant="secondary" size="sm">Annuler</Button></DialogClose>
          <Button variant="destructive" size="sm" disabled={isPending} onClick={onConfirm}>Supprimer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RecentCashflowPanel({ locale }: { locale: Locale }) {
  const snap = useSyncExternalStore(subscribeAdminAccounting, getAdminAccountingSnapshot);

  if (snap.cashflowPoints.length === 0) {
    return null;
  }

  return (
    <div className="border border-charcoal/10 bg-white/80">
      <div className="border-b border-charcoal/10 px-4 py-3">
        <h2 className="text-[13px] font-medium text-charcoal">Flux recent</h2>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Entrees</TableHead>
            <TableHead>Sorties</TableHead>
            <TableHead>Solde</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {snap.cashflowPoints.map((point) => (
            <TableRow key={point.date}>
              <TableCell className="text-xs text-charcoal/60">{fmtDate(point.date, locale)}</TableCell>
              <TableCell className="font-medium text-emerald-700">{formatCurrency(point.moneyIn, locale)}</TableCell>
              <TableCell className="font-medium text-red-600">{formatCurrency(point.moneyOut, locale)}</TableCell>
              <TableCell className="text-charcoal/66">{formatCurrency(point.balance, locale)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// ─── CAPITAL TAB ──────────────────────────────────────────────────────────────

const EMPTY_CAPITAL: CapitalEntryInput = { kind: 'initial', amount: 0, date: new Date().toISOString().slice(0, 10), note: '' };

function CapitalDialog({ initial, onClose }: { initial: CapitalEntryInput & { id?: string }; onClose: () => void }) {
  const [draft, setDraft] = useState<CapitalEntryInput>({ ...initial });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  function handleSave() {
    if (draft.amount <= 0) { setError('Montant invalide.'); return; }
    startTransition(async () => {
      try {
        initial.id ? await updateCapitalEntry(initial.id, draft) : await createCapitalEntry(draft);
        onClose();
      } catch (e) { setError(getAccountingActionErrorMessage(e)); }
    });
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial.id ? 'Modifier le capital' : 'Nouveau capital'}</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select value={draft.kind} onValueChange={(v) => setDraft((p) => ({ ...p, kind: v as CapitalEntryKind }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="initial">Capital initial</SelectItem>
                <SelectItem value="addition">Apport supplémentaire</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Montant (DZD)</Label>
              <Input type="number" min={0} value={draft.amount} onChange={(e) => setDraft((p) => ({ ...p, amount: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={draft.date} onChange={(e) => setDraft((p) => ({ ...p, date: e.target.value }))} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Note</Label>
            <Input value={draft.note ?? ''} onChange={(e) => setDraft((p) => ({ ...p, note: e.target.value }))} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="secondary" size="sm">Annuler</Button></DialogClose>
          <Button size="sm" disabled={isPending} onClick={handleSave}>{initial.id ? 'Mettre à jour' : 'Créer'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CapitalTab({ locale }: { locale: Locale }) {
  const snap = useSyncExternalStore(subscribeAdminAccounting, getAdminAccountingSnapshot);
  const [dialog, setDialog] = useState<(CapitalEntryInput & { id?: string }) | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const total = snap.capitalEntries.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-charcoal/60">Total : <strong>{formatCurrency(total, locale)}</strong></p>
        <Button size="sm" onClick={() => setDialog(EMPTY_CAPITAL)}>
          <Plus className="h-4 w-4 me-1" /> Nouvel apport
        </Button>
      </div>
      <div className="border border-charcoal/10 bg-white/80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Montant</TableHead>
              <TableHead>Note</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {snap.capitalEntries.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-charcoal/40">Aucune entrée</TableCell></TableRow>
            ) : snap.capitalEntries.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="text-xs text-charcoal/60">{fmtDate(e.date, locale)}</TableCell>
                <TableCell><Badge variant="paid">{e.kind === 'initial' ? 'Initial' : 'Apport'}</Badge></TableCell>
                <TableCell className="font-medium">{formatCurrency(e.amount, locale)}</TableCell>
                <TableCell className="text-xs text-charcoal/60">{e.note || '—'}</TableCell>
                <TableCell>
                  <RowActions
                    onEdit={() => setDialog({ id: e.id, kind: e.kind, amount: e.amount, date: e.date, note: e.note })}
                    onDelete={() => setDeleteId(e.id)}
                    disabled={isPending}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {dialog && <CapitalDialog initial={dialog} onClose={() => setDialog(null)} />}
      <DeleteDialog open={Boolean(deleteId)} onClose={() => setDeleteId(null)} isPending={isPending}
        onConfirm={() => startTransition(async () => { if (deleteId) { await deleteCapitalEntry(deleteId); setDeleteId(null); } })} />
    </div>
  );
}

// ─── EXPENSES TAB ─────────────────────────────────────────────────────────────

const EMPTY_EXPENSE: ExpenseEntryInput = { amount: 0, purpose: 'products', date: new Date().toISOString().slice(0, 10) };

function ExpenseDialog({ initial, onClose }: { initial: ExpenseEntryInput & { id?: string }; onClose: () => void }) {
  const [draft, setDraft] = useState<ExpenseEntryInput>({ ...initial });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  function handleSave() {
    if (draft.amount <= 0) { setError('Montant invalide.'); return; }
    startTransition(async () => {
      try {
        initial.id ? await updateExpenseEntry(initial.id, draft) : await createExpenseEntry(draft);
        onClose();
      } catch (e) { setError(getAccountingActionErrorMessage(e)); }
    });
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial.id ? 'Modifier la dépense' : 'Nouvelle dépense'}</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label>Catégorie</Label>
            <Select value={draft.purpose} onValueChange={(v) => setDraft((p) => ({ ...p, purpose: v as ExpensePurpose }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {expensePurposeOptions.map((p) => <SelectItem key={p} value={p}>{PURPOSE_LABEL[p]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Montant (DZD)</Label>
              <Input type="number" min={0} value={draft.amount} onChange={(e) => setDraft((p) => ({ ...p, amount: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={draft.date} onChange={(e) => setDraft((p) => ({ ...p, date: e.target.value }))} />
            </div>
          </div>
          {draft.purpose === 'other' && (
            <div className="space-y-1.5">
              <Label>Précision</Label>
              <Input value={draft.customPurposeNote ?? ''} onChange={(e) => setDraft((p) => ({ ...p, customPurposeNote: e.target.value }))} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label>Note</Label>
            <Input value={draft.note ?? ''} onChange={(e) => setDraft((p) => ({ ...p, note: e.target.value }))} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="secondary" size="sm">Annuler</Button></DialogClose>
          <Button size="sm" disabled={isPending} onClick={handleSave}>{initial.id ? 'Mettre à jour' : 'Créer'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ExpensesTab({ locale }: { locale: Locale }) {
  const snap = useSyncExternalStore(subscribeAdminAccounting, getAdminAccountingSnapshot);
  const [dialog, setDialog] = useState<(ExpenseEntryInput & { id?: string }) | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [filterPurpose, setFilterPurpose] = useState<ExpensePurpose | 'all'>('all');

  const filtered = filterPurpose === 'all'
    ? snap.expenses
    : snap.expenses.filter((e) => e.purpose === filterPurpose);
  const total = filtered.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Select value={filterPurpose} onValueChange={(v) => setFilterPurpose(v as typeof filterPurpose)}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Toutes catégories" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes catégories</SelectItem>
              {expensePurposeOptions.map((p) => <SelectItem key={p} value={p}>{PURPOSE_LABEL[p]}</SelectItem>)}
            </SelectContent>
          </Select>
          <p className="text-sm text-charcoal/60">Total : <strong>{formatCurrency(total, locale)}</strong></p>
        </div>
        <Button size="sm" onClick={() => setDialog(EMPTY_EXPENSE)}>
          <Plus className="h-4 w-4 me-1" /> Nouvelle dépense
        </Button>
      </div>
      <div className="border border-charcoal/10 bg-white/80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Catégorie</TableHead>
              <TableHead>Montant</TableHead>
              <TableHead>Note</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-charcoal/40">Aucune dépense</TableCell></TableRow>
            ) : filtered.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="text-xs text-charcoal/60">{fmtDate(e.date, locale)}</TableCell>
                <TableCell>
                  <Badge variant="unpaid">{PURPOSE_LABEL[e.purpose]}</Badge>
                  {e.customPurposeNote && <p className="mt-0.5 text-xs text-charcoal/50">{e.customPurposeNote}</p>}
                </TableCell>
                <TableCell className="font-medium">{formatCurrency(e.amount, locale)}</TableCell>
                <TableCell className="text-xs text-charcoal/60">{e.note || '—'}</TableCell>
                <TableCell>
                  <RowActions
                    onEdit={() => setDialog({ id: e.id, amount: e.amount, purpose: e.purpose, date: e.date, note: e.note, customPurposeNote: e.customPurposeNote })}
                    onDelete={() => setDeleteId(e.id)}
                    disabled={isPending}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {dialog && <ExpenseDialog initial={dialog} onClose={() => setDialog(null)} />}
      <DeleteDialog open={Boolean(deleteId)} onClose={() => setDeleteId(null)} isPending={isPending}
        onConfirm={() => startTransition(async () => { if (deleteId) { await deleteExpenseEntry(deleteId); setDeleteId(null); } })} />
    </div>
  );
}

// ─── WORKERS TAB ──────────────────────────────────────────────────────────────

const EMPTY_WORKER: WorkerInput = { name: '', role: '', phone: '', isActive: true, defaultPaymentNote: '' };

function WorkerDialog({ initial, onClose }: { initial: WorkerInput & { id?: string }; onClose: () => void }) {
  const [draft, setDraft] = useState<WorkerInput>({ ...initial });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  function handleSave() {
    if (!draft.name.trim()) { setError('Nom requis.'); return; }
    startTransition(async () => {
      try {
        initial.id ? await updateWorker(initial.id, draft) : await createWorker(draft);
        onClose();
      } catch (e) { setError(getAccountingActionErrorMessage(e)); }
    });
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial.id ? 'Modifier l\'employé' : 'Nouvel employé'}</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Nom</Label>
              <Input value={draft.name} onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Rôle</Label>
              <Input value={draft.role ?? ''} onChange={(e) => setDraft((p) => ({ ...p, role: e.target.value }))} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Téléphone</Label>
            <Input value={draft.phone ?? ''} onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label>Note de paiement par défaut</Label>
            <Input value={draft.defaultPaymentNote ?? ''} onChange={(e) => setDraft((p) => ({ ...p, defaultPaymentNote: e.target.value }))} />
          </div>
          <div className="flex items-center gap-2">
            <Switch id="worker-active" checked={draft.isActive} onCheckedChange={(v) => setDraft((p) => ({ ...p, isActive: v }))} />
            <Label htmlFor="worker-active">Actif</Label>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="secondary" size="sm">Annuler</Button></DialogClose>
          <Button size="sm" disabled={isPending} onClick={handleSave}>{initial.id ? 'Mettre à jour' : 'Créer'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function WorkersTab({ locale }: { locale: Locale }) {
  const snap = useSyncExternalStore(subscribeAdminAccounting, getAdminAccountingSnapshot);
  const [dialog, setDialog] = useState<(WorkerInput & { id?: string }) | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState('');

  const totals = getWorkerPaymentTotalsFromSnapshot(snap);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-charcoal/60">{snap.workers.length} employé{snap.workers.length !== 1 ? 's' : ''}</p>
        <Button size="sm" onClick={() => setDialog(EMPTY_WORKER)}>
          <Plus className="h-4 w-4 me-1" /> Nouvel employé
        </Button>
      </div>
      {actionError ? <p className="text-sm text-red-600">{actionError}</p> : null}
      <div className="border border-charcoal/10 bg-white/80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nom</TableHead>
              <TableHead>Rôle</TableHead>
              <TableHead>Téléphone</TableHead>
              <TableHead>Total payé</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {snap.workers.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-charcoal/40">Aucun employé</TableCell></TableRow>
            ) : snap.workers.map((w) => {
              const workerTotal = totals.find((t) => t.workerId === w.id)?.totalPaid ?? 0;
              return (
                <TableRow key={w.id}>
                  <TableCell className="font-medium">{w.name}</TableCell>
                  <TableCell className="text-charcoal/60">{w.role || '—'}</TableCell>
                  <TableCell className="text-charcoal/60">{w.phone || '—'}</TableCell>
                  <TableCell>{formatCurrency(workerTotal, locale)}</TableCell>
                  <TableCell>
                    <Badge variant={w.isActive ? 'active' : 'inactive'}>{w.isActive ? 'Actif' : 'Inactif'}</Badge>
                  </TableCell>
                  <TableCell>
                    <RowActions
                      onEdit={() => setDialog({ id: w.id, name: w.name, role: w.role, phone: w.phone, isActive: w.isActive, defaultPaymentNote: w.defaultPaymentNote })}
                      onDelete={() => setDeleteId(w.id)}
                      disabled={isPending}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {dialog && <WorkerDialog initial={dialog} onClose={() => setDialog(null)} />}
      <DeleteDialog open={Boolean(deleteId)} onClose={() => setDeleteId(null)} isPending={isPending}
        onConfirm={() => startTransition(async () => {
          if (!deleteId) {
            return;
          }
          try {
            setActionError('');
            await deleteWorker(deleteId);
            setDeleteId(null);
          } catch (error) {
            setActionError(getAccountingActionErrorMessage(error));
          }
        })} />
    </div>
  );
}

// ─── WORKER PAYMENTS TAB ──────────────────────────────────────────────────────

function WorkerPaymentDialog({
  initial, workers, onClose
}: { initial: WorkerPaymentInput & { id?: string }; workers: Worker[]; onClose: () => void }) {
  const [draft, setDraft] = useState<WorkerPaymentInput>({ ...initial });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const selectableWorkers = workers.filter(
    (worker) => worker.isActive || worker.id === draft.workerId,
  );

  function handleSave() {
    if (!draft.workerId) { setError('Sélectionnez un employé.'); return; }
    if (draft.amount <= 0) { setError('Montant invalide.'); return; }
    startTransition(async () => {
      try {
        initial.id ? await updateWorkerPayment(initial.id, draft) : await createWorkerPayment(draft);
        onClose();
      } catch (e) { setError(getAccountingActionErrorMessage(e)); }
    });
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial.id ? 'Modifier le paiement' : 'Nouveau paiement'}</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label>Employé</Label>
            <Select value={draft.workerId} onValueChange={(v) => {
              const worker = workers.find((w) => w.id === v);
              setDraft((p) => ({ ...p, workerId: v, note: worker?.defaultPaymentNote ?? p.note }));
            }}>
              <SelectTrigger><SelectValue placeholder="Choisir…" /></SelectTrigger>
              <SelectContent>
                {selectableWorkers.map((w) => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Montant (DZD)</Label>
              <Input type="number" min={0} value={draft.amount} onChange={(e) => setDraft((p) => ({ ...p, amount: Number(e.target.value) }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input type="date" value={draft.date} onChange={(e) => setDraft((p) => ({ ...p, date: e.target.value }))} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Note</Label>
            <Input value={draft.note ?? ''} onChange={(e) => setDraft((p) => ({ ...p, note: e.target.value }))} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="secondary" size="sm">Annuler</Button></DialogClose>
          <Button size="sm" disabled={isPending} onClick={handleSave}>{initial.id ? 'Mettre à jour' : 'Créer'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function WorkerPaymentsTab({ locale }: { locale: Locale }) {
  const snap = useSyncExternalStore(subscribeAdminAccounting, getAdminAccountingSnapshot);
  const emptyPayment: WorkerPaymentInput = { workerId: '', amount: 0, date: new Date().toISOString().slice(0, 10) };
  const [dialog, setDialog] = useState<(WorkerPaymentInput & { id?: string }) | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const total = snap.workerPayments.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-charcoal/60">Total versé : <strong>{formatCurrency(total, locale)}</strong></p>
        <Button size="sm" onClick={() => setDialog(emptyPayment)}>
          <Plus className="h-4 w-4 me-1" /> Nouveau paiement
        </Button>
      </div>
      <div className="border border-charcoal/10 bg-white/80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Employé</TableHead>
              <TableHead>Montant</TableHead>
              <TableHead>Note</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {snap.workerPayments.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-charcoal/40">Aucun paiement</TableCell></TableRow>
            ) : snap.workerPayments.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="text-xs text-charcoal/60">{fmtDate(p.date, locale)}</TableCell>
                <TableCell className="font-medium">{p.workerName}</TableCell>
                <TableCell>{formatCurrency(p.amount, locale)}</TableCell>
                <TableCell className="text-xs text-charcoal/60">{p.note || '—'}</TableCell>
                <TableCell>
                  <RowActions
                    onEdit={() => setDialog({ id: p.id, workerId: p.workerId, amount: p.amount, date: p.date, note: p.note })}
                    onDelete={() => setDeleteId(p.id)}
                    disabled={isPending}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {dialog && <WorkerPaymentDialog initial={dialog} workers={snap.workers} onClose={() => setDialog(null)} />}
      <DeleteDialog open={Boolean(deleteId)} onClose={() => setDeleteId(null)} isPending={isPending}
        onConfirm={() => startTransition(async () => { if (deleteId) { await deleteWorkerPayment(deleteId); setDeleteId(null); } })} />
    </div>
  );
}

// ─── LEDGER TAB ───────────────────────────────────────────────────────────────

function LedgerTab({ locale }: { locale: Locale }) {
  const snap = useSyncExternalStore(subscribeAdminAccounting, getAdminAccountingSnapshot);
  const [dirFilter, setDirFilter] = useState<'all' | 'in' | 'out'>('all');

  const filtered = dirFilter === 'all' ? snap.ledger
    : snap.ledger.filter((e) => e.direction === dirFilter);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="flex border border-charcoal/12 bg-white">
          {(['all', 'in', 'out'] as const).map((d) => (
            <button key={d} type="button" onClick={() => setDirFilter(d)}
              className={cn('px-3 py-2 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors',
                dirFilter === d ? 'bg-charcoal text-cream' : 'text-charcoal/62 hover:bg-[#F4ECE2]')}>
              {d === 'all' ? 'Tout' : d === 'in' ? 'Entrées' : 'Sorties'}
            </button>
          ))}
        </div>
        <p className="text-xs text-charcoal/50">{filtered.length} mouvement{filtered.length !== 1 ? 's' : ''}</p>
      </div>
      <div className="border border-charcoal/10 bg-white/80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Libellé</TableHead>
              <TableHead>Montant</TableHead>
              <TableHead>Solde cumulé</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-charcoal/40">Aucun mouvement</TableCell></TableRow>
            ) : [...filtered].reverse().map((e) => (
              <TableRow key={e.id}>
                <TableCell className="text-xs text-charcoal/60">{fmtDate(e.date, locale)}</TableCell>
                <TableCell>
                  <Badge variant={LEDGER_VARIANT[e.type]}>{LEDGER_LABEL[e.type]}</Badge>
                </TableCell>
                <TableCell className="text-sm">{e.labelFr}</TableCell>
                <TableCell className={cn('font-medium', e.direction === 'in' ? 'text-emerald-700' : 'text-red-600')}>
                  {e.direction === 'in' ? '+' : '−'}{formatCurrency(e.amount, locale)}
                </TableCell>
                <TableCell className="text-charcoal/60">{formatCurrency(e.runningBalance, locale)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// ─── MAIN VIEW ────────────────────────────────────────────────────────────────

export function AdminAccountingView() {
  const locale = useLocaleStore((s) => s.locale);
  const snap = useSyncExternalStore(subscribeAdminAccounting, getAdminAccountingSnapshot);
  const balance = getEstimatedBalance(snap.overview);

  useEffect(() => {
    void refreshAdminAccountingSnapshot();

    const handleFocus = () => {
      void refreshAdminAccountingSnapshot();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshAdminAccountingSnapshot();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <div className="space-y-5" dir={getDirection(locale)}>
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-charcoal">Comptabilité</h1>
        <p className="mt-0.5 text-sm text-charcoal/56">Capital, dépenses, employés et grand livre</p>
      </div>

      {snap.loadError ? (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {getAccountingActionErrorMessage(new Error(snap.loadError))}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {[
          { label: 'Capital injecté', value: formatCurrency(snap.overview.initialCapital + snap.overview.totalCapitalAdded, locale) },
          { label: 'Sous-total produits', value: formatCurrency(snap.overview.grossSales, locale) },
          { label: 'COGS', value: formatCurrency(snap.overview.costOfGoodsSold, locale) },
          { label: 'Profit brut', value: formatCurrency(snap.overview.grossProfit, locale) },
          { label: 'Dépenses cumulées', value: formatCurrency(snap.overview.totalExpenses, locale) },
          { label: 'Livraison collectée', value: formatCurrency(snap.overview.shippingCollected, locale) },
          { label: 'Revenus produits nets', value: formatCurrency(snap.overview.realizedRevenue, locale) },
          { label: 'Solde estimé', value: formatCurrency(balance, locale) },
        ].map(({ label, value }) => (
          <StatCard key={label} label={label} value={value} />
        ))}
      </div>

      <RecentCashflowPanel locale={locale} />

      <Tabs defaultValue="capital">
        <TabsList>
          <TabsTrigger value="capital">Capital</TabsTrigger>
          <TabsTrigger value="expenses">Dépenses</TabsTrigger>
          <TabsTrigger value="workers">Employés</TabsTrigger>
          <TabsTrigger value="payments">Paiements</TabsTrigger>
          <TabsTrigger value="ledger">Grand livre</TabsTrigger>
        </TabsList>
        <TabsContent value="capital"><CapitalTab locale={locale} /></TabsContent>
        <TabsContent value="expenses"><ExpensesTab locale={locale} /></TabsContent>
        <TabsContent value="workers"><WorkersTab locale={locale} /></TabsContent>
        <TabsContent value="payments"><WorkerPaymentsTab locale={locale} /></TabsContent>
        <TabsContent value="ledger"><LedgerTab locale={locale} /></TabsContent>
      </Tabs>
    </div>
  );
}
