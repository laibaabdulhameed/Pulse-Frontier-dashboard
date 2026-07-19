'use client';

import { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { findAccountByCode, creditedSalesperson } from '../lib/accounts';
import { getAccounts, createAccount, updateAccount } from '../lib/api/accounts';
import { getSales, createSale, updateSale } from '../lib/api/sales';
import { getPayouts, updatePayout as updatePayoutApi, runPayoutBatch as runPayoutBatchApi } from '../lib/api/payouts';
import { getAdjustments, createAdjustment } from '../lib/api/adjustments';

const AppContext = createContext(null);

function isoLocalDate(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function AppProvider({ children }) {
  const [accounts, setAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [sales, setSales] = useState([]);
  const [salesLoading, setSalesLoading] = useState(true);
  const [payouts, setPayouts] = useState([]);
  const [payoutsLoading, setPayoutsLoading] = useState(true);
  const [adjustments, setAdjustments] = useState([]);
  const [adjustmentsLoading, setAdjustmentsLoading] = useState(true);
  const [simulatedToday, setSimulatedTodayState] = useState(new Date());
  const [toasts, setToasts] = useState([]);

  const toast = useCallback(msg => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, msg }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3600);
  }, []);

  useEffect(() => {
    getAccounts()
      .then(data => setAccounts(data))
      .catch(err => toast(`Failed to load accounts: ${err.message}`))
      .finally(() => setAccountsLoading(false));
  }, [toast]);

  useEffect(() => {
    getSales()
      .then(data => setSales(data))
      .catch(err => toast(`Failed to load sales: ${err.message}`))
      .finally(() => setSalesLoading(false));
  }, [toast]);

  useEffect(() => {
    getPayouts()
      .then(data => setPayouts(data))
      .catch(err => toast(`Failed to load payouts: ${err.message}`))
      .finally(() => setPayoutsLoading(false));
  }, [toast]);

  useEffect(() => {
    getAdjustments()
      .then(data => setAdjustments(data))
      .catch(err => toast(`Failed to load adjustments: ${err.message}`))
      .finally(() => setAdjustmentsLoading(false));
  }, [toast]);

  // derived from unconsumed adjustment rows — same { payeeId: amount } shape
  // as before, so PayoutsTable and everything else downstream is unaffected
  const pendingAdjustments = useMemo(() => {
    const map = {};
    adjustments.forEach(adj => {
      if (adj.consumedIn == null) {
        map[adj.payeeId] = (map[adj.payeeId] || 0) + adj.amount;
      }
    });
    return map;
  }, [adjustments]);

  const setSimulatedToday = useCallback(dateValue => {
    if (!dateValue) return;
    const d = new Date(dateValue + 'T12:00:00');
    setSimulatedTodayState(d);
    toast(`Batch clock set to ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}.`);
  }, [toast]);

  const setAccountStatus = useCallback(async (id, status) => {
    const a = accounts.find(x => x.id === id);
    try {
      const updated = await updateAccount(id, { status });
      setAccounts(prev => prev.map(x => (x.id === id ? updated : x)));
      if (a) toast(`${a.name} set to ${status}${status === 'Hold' ? ' — will accrue but skip the next payout batch.' : '.'}`);
    } catch (err) {
      toast(`Failed to update status: ${err.message}`);
    }
  }, [accounts, toast]);

  const setSaleStatus = useCallback(async (id, status) => {
    const s = sales.find(x => x.id === id);
    try {
      const updated = await updateSale(id, { status });
      setSales(prev => prev.map(x => (x.id === id ? updated : x)));
      if (s) {
        toast(status === 'Refund Requested'
          ? `Refund requested for ${s.order}. Commission stays as-is until the refund is approved.`
          : `${s.order} status set to ${status}.`);
      }
    } catch (err) {
      toast(`Failed to update sale status: ${err.message}`);
    }
  }, [sales, toast]);

  const rejectRefund = useCallback(async id => {
    const s = sales.find(x => x.id === id);
    try {
      const updated = await updateSale(id, { status: 'Approved' });
      setSales(prev => prev.map(x => (x.id === id ? updated : x)));
      if (s) toast(`Refund request for ${s.order} rejected — sale restored to Approved.`);
    } catch (err) {
      toast(`Failed to reject refund: ${err.message}`);
    }
  }, [sales, toast]);

  const approveRefund = useCallback(async id => {
    const s = sales.find(x => x.id === id);
    if (!s) return;
    const wasPersonalBatched = !!s.personalBatchId;
    const wasOverrideBatched = !!s.overrideBatchId;

    const { saleCommission } = await import('../lib/commissions');
    const prevCommission = saleCommission(s);
    const payee = findAccountByCode(accounts, s.code);
    const owner = payee?.type === 'recruited' ? accounts.find(x => x.id === payee.recruitedBy) : null;

    try {
      const updatedSale = await updateSale(id, {
        status: 'Refunded',
        personalBatchId: null,
        overrideBatchId: null,
      });
      setSales(prev => prev.map(x => (x.id === id ? updatedSale : x)));

      if (wasPersonalBatched || wasOverrideBatched) {
        // each clawback is now its own traceable ledger row, not a
        // running number — source_sale_id ties it back to this refund
        const created = [];
        if (wasPersonalBatched && prevCommission.personal > 0 && payee) {
          const adj = await createAdjustment({
            payeeId: payee.id,
            sourceSaleId: s.id,
            amount: -prevCommission.personal,
            reason: 'refund_clawback',
          });
          created.push(adj);
        }
        if (wasOverrideBatched && prevCommission.override > 0 && owner) {
          const adj = await createAdjustment({
            payeeId: owner.id,
            sourceSaleId: s.id,
            amount: -prevCommission.override,
            reason: 'refund_clawback',
          });
          created.push(adj);
        }
        setAdjustments(prev => [...prev, ...created]);
        toast(`Refund approved for ${s.order}. A clawback adjustment was queued for the next payout batch.`);
      } else {
        toast(`Refund approved for ${s.order} — commission zeroed, it hadn't been batched yet.`);
      }
    } catch (err) {
      toast(`Failed to approve refund: ${err.message}`);
    }
  }, [sales, accounts, toast]);

  const runPayoutBatch = useCallback(async () => {
    try {
      const result = await runPayoutBatchApi(isoLocalDate(simulatedToday));

      if (result.created > 0) {
        setSales(result.sales);
        setPayouts(result.payouts);
        setAccounts(result.accounts);
        setAdjustments(result.adjustments); // picks up consumed_in stamps
        let msg = `${result.label} created: ${result.created} payout line${result.created === 1 ? '' : 's'}.`;
        if (result.notYetEligibleCount > 0) msg += ` (${result.notYetEligibleCount} more sale${result.notYetEligibleCount === 1 ? '' : 's'} still waiting on eligibility.)`;
        toast(msg);
      } else if (result.notYetEligibleCount > 0) {
        toast(`Nothing to batch as of ${result.batchLabelDate} — ${result.notYetEligibleCount} approved sale${result.notYetEligibleCount === 1 ? '' : 's'} still within the 30-day/month-end wait.`);
      } else {
        toast('Nothing to batch — no approved, unbatched, eligible commission or pending adjustments right now.');
      }
    } catch (err) {
      toast(`Failed to run payout batch: ${err.message}`);
    }
  }, [simulatedToday, toast]);

  const approvePayout = useCallback(async id => {
    const date = new Date();
    date.setDate(date.getDate() + 5);
    const paidDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const p = payouts.find(x => x.id === id);
    const acc = p ? accounts.find(a => a.id === p.payeeId) : null;
    try {
      const updated = await updatePayoutApi(id, { status: 'Scheduled', paidDate });
      setPayouts(prev => prev.map(x => (x.id === id ? updated : x)));
      if (acc) toast(`Payout for ${acc.name} approved — scheduled for ${paidDate}.`);
    } catch (err) {
      toast(`Failed to approve payout: ${err.message}`);
    }
  }, [payouts, accounts, toast]);

  const markPaid = useCallback(async id => {
    const paidDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const p = payouts.find(x => x.id === id);
    const acc = p ? accounts.find(a => a.id === p.payeeId) : null;
    try {
      const updated = await updatePayoutApi(id, { status: 'Paid', paidDate });
      setPayouts(prev => prev.map(x => (x.id === id ? updated : x)));
      if (p && acc) toast(`Marked paid: ${acc.name}, $${(p.personal + p.override + p.adjustment).toFixed(2)}.`);
    } catch (err) {
      toast(`Failed to mark paid: ${err.message}`);
    }
  }, [payouts, accounts, toast]);

  const saveAccount = useCallback(async accountData => {
    try {
      const created = await createAccount(accountData);
      setAccounts(prev => [...prev, created]);
      toast(`${created.name} added as ${created.type === 'primary' ? 'a Salesperson' : 'an Influencer'} (${created.code}).`);
    } catch (err) {
      toast(`Failed to add account: ${err.message}`);
      throw err;
    }
  }, [toast]);

  const saveManualSale = useCallback(async saleData => {
    const { soldByName, ...payload } = saleData;
    try {
      const created = await createSale(payload);
      setSales(prev => [...prev, created]);
      toast(`Sale ${created.order} added for ${soldByName} ($${created.amount.toFixed(2)}, ${created.status}).`);
      return created.id;
    } catch (err) {
      toast(`Failed to add sale: ${err.message}`);
      throw err;
    }
  }, [toast]);

  const value = {
    accounts, accountsLoading, sales, salesLoading, payouts, payoutsLoading,
    pendingAdjustments, adjustmentsLoading, simulatedToday, toasts,
    setSimulatedToday, setAccountStatus, setSaleStatus, rejectRefund, approveRefund,
    runPayoutBatch, approvePayout, markPaid, saveAccount, saveManualSale,
    creditedSalesperson: account => creditedSalesperson(accounts, account),
    findAccountByCode: code => findAccountByCode(accounts, code),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}