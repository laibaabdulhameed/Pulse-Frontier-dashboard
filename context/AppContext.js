// context/AppContext.js
'use client';

import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { findAccountByCode, creditedSalesperson } from '../lib/accounts';
import { getAccounts, createAccount, updateAccount } from '../lib/api/accounts';
import { getSales, createSale, updateSale, approveRefundApi } from '../lib/api/sales';
import { getPayouts, updatePayout, runPayoutBatch as runPayoutBatchApi } from '../lib/api/payouts';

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
  const [simulatedToday, setSimulatedTodayState] = useState(new Date());
  const [toasts, setToasts] = useState([]);

  const toast = useCallback(msg => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, msg }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3600);
  }, []);

  const loadAccounts = useCallback(() => {
    return getAccounts()
      .then(data => setAccounts(data))
      .catch(err => toast(`Failed to load accounts: ${err.message}`));
  }, [toast]);

  const loadSales = useCallback(() => {
    return getSales()
      .then(data => setSales(data))
      .catch(err => toast(`Failed to load sales: ${err.message}`));
  }, [toast]);

  const loadPayouts = useCallback(() => {
    return getPayouts()
      .then(data => setPayouts(data))
      .catch(err => toast(`Failed to load payouts: ${err.message}`));
  }, [toast]);

  useEffect(() => { loadAccounts().finally(() => setAccountsLoading(false)); }, [loadAccounts]);
  useEffect(() => { loadSales().finally(() => setSalesLoading(false)); }, [loadSales]);
  useEffect(() => { loadPayouts().finally(() => setPayoutsLoading(false)); }, [loadPayouts]);

  // ASSUMPTION: no adjustments/rollup endpoint exists yet (schema step 6),
  // so this can't reflect real unbatched clawbacks yet. Kept as an empty
  // map so `unpaidOwed` math elsewhere doesn't break — revisit once a
  // rollup endpoint exists.
  const pendingAdjustments = {};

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

  // Per schema doc step 5, refund approval is a dedicated endpoint that
  // handles the clawback/adjustment ledger server-side — the frontend no
  // longer computes commission math or adjustments locally, it just calls
  // the endpoint and reflects whatever comes back.
  const approveRefund = useCallback(async id => {
    const s = sales.find(x => x.id === id);
    if (!s) return;
    try {
      const updated = await approveRefundApi(id);
      setSales(prev => prev.map(x => (x.id === id ? updated : x)));
      toast(`Refund approved for ${s.order}.`);
    } catch (err) {
      toast(`Failed to approve refund: ${err.message}`);
    }
  }, [sales, toast]);

  // ASSUMPTION: exact response shape of the batch-run endpoint is unverified
  // (see lib/api/payouts.js). Safest approach until the real backend exists:
  // call it, then re-fetch sales/payouts/accounts fresh rather than trying
  // to merge a partial/guessed response into local state.
  const runPayoutBatch = useCallback(async () => {
    try {
      const result = await runPayoutBatchApi(isoLocalDate(simulatedToday));
      await Promise.all([loadSales(), loadPayouts(), loadAccounts()]);

      if (result.createdLines?.length > 0) {
        toast(`${result.batchLabel || 'Batch'} created: ${result.createdLines.length} payout line${result.createdLines.length === 1 ? '' : 's'}.`);
      } else {
        toast('Nothing to batch — no eligible commission right now.');
      }
    } catch (err) {
      toast(`Failed to run payout batch: ${err.message}`);
    }
  }, [simulatedToday, loadSales, loadPayouts, loadAccounts, toast]);

  const approvePayout = useCallback(async id => {
    const date = new Date();
    date.setDate(date.getDate() + 5);
    const paidDate = isoLocalDate(date);
    const p = payouts.find(x => x.id === id);
    const acc = p ? accounts.find(a => a.id === p.payeeId) : null;
    try {
      const updated = await updatePayout(id, { status: 'Scheduled', paidDate });
      setPayouts(prev => prev.map(x => (x.id === id ? updated : x)));
      if (acc) toast(`Payout for ${acc.name} approved — scheduled.`);
    } catch (err) {
      toast(`Failed to approve payout: ${err.message}`);
    }
  }, [payouts, accounts, toast]);

  const markPaid = useCallback(async id => {
    const paidDate = isoLocalDate(new Date());
    const p = payouts.find(x => x.id === id);
    const acc = p ? accounts.find(a => a.id === p.payeeId) : null;
    try {
      const updated = await updatePayout(id, { status: 'Paid', paidDate });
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
    accounts, accountsLoading, sales, salesLoading, payouts, payoutsLoading, pendingAdjustments, simulatedToday, toasts,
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