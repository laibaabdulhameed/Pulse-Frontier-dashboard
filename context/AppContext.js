// lib/AppContext.js
'use client';

import { createContext, useContext, useState, useCallback } from 'react';
import { saleCommission, payoutEligibleDate, isPayoutEligible } from '../lib/commissions';
import { findAccountByCode, creditedSalesperson } from '../lib/accounts';

const AppContext = createContext(null);

const SEED_ACCOUNTS = [
  { id: 'marcus', name: 'Marcus Webb', email: 'marcus@pulsefrontier.com', type: 'primary', code: 'MARCUS10', rate: 10, overrideRate: 3, discountRate: 10, recruitedBy: null, status: 'Active' },
  { id: 'dana', name: 'Dana Ruiz', email: 'dana@pulsefrontier.com', type: 'primary', code: 'DANA12', rate: 12, overrideRate: 2.5, discountRate: 12, recruitedBy: null, status: 'Active' },
  { id: 'priya', name: 'Priya Shah', email: 'priya@pulsefrontier.com', type: 'primary', code: 'PRIYA11', rate: 11, overrideRate: 2, discountRate: 10, recruitedBy: null, status: 'Active' },
  { id: 'jordan', name: 'Jordan Lee', email: 'jordan@pulsefrontier.com', type: 'primary', code: 'JORDAN9', rate: 9, overrideRate: 2, discountRate: 10, recruitedBy: null, status: 'Pending Setup' },
  { id: 'casey', name: 'Casey Nguyen', email: 'casey@example.com', type: 'recruited', code: 'CASEY-N10', rate: 13, overrideRate: 0, discountRate: 10, recruitedBy: 'marcus', status: 'Active' },
  { id: 'ray', name: 'Ray Patton', email: 'ray@example.com', type: 'recruited', code: 'RAY-P8', rate: 13, overrideRate: 0, discountRate: 8, recruitedBy: 'marcus', status: 'Hold' },
  { id: 'jess', name: 'Jess Lin', email: 'jess@example.com', type: 'recruited', code: 'JESSL9', rate: 13, overrideRate: 0, discountRate: 9, recruitedBy: 'dana', status: 'Active' },
  { id: 'omar', name: 'Omar Delgado', email: 'omar@example.com', type: 'recruited', code: 'OMARD12', rate: 13, overrideRate: 0, discountRate: 12, recruitedBy: 'priya', status: 'Active' },
  { id: 'lena', name: 'Lena Ford', email: 'lena@example.com', type: 'recruited', code: 'LENAF7', rate: 13, overrideRate: 0, discountRate: 10, recruitedBy: 'dana', status: 'Active' },
];

const SEED_SALES = [
  { id: 1, date: '2026-07-16', order: '#PF-1842', customer: 'Thomas Reed', product: 'PulseAim Pro', amount: 1200.00, code: 'CASEY-N10', status: 'Return Window', personalRate: 10, overrideRate: 3, personalBatchId: null, overrideBatchId: null },
  { id: 2, date: '2026-07-14', order: '#PF-1836', customer: 'Alex Moore', product: 'ShotPulse × 4', amount: 396.00, code: 'MARCUS10', status: 'Approved', personalRate: 10, overrideRate: 0, personalBatchId: null, overrideBatchId: null },
  { id: 3, date: '2026-07-12', order: '#PF-1825', customer: 'Carla West', product: 'PulseAim', amount: 699.00, code: 'DANA12', status: 'Approved', personalRate: 12, overrideRate: 0, personalBatchId: null, overrideBatchId: null },
  { id: 4, date: '2026-07-09', order: '#PF-1809', customer: 'Brian Cole', product: 'ShotPulse', amount: 99.00, code: 'JESSL9', status: 'Refunded', personalRate: 9, overrideRate: 2.5, personalBatchId: null, overrideBatchId: null },
  { id: 5, date: '2026-07-05', order: '#PF-1778', customer: 'Nicole Hart', product: 'PulseAim Pro', amount: 1200.00, code: 'RAY-P8', status: 'Approved', personalRate: 8, overrideRate: 3, personalBatchId: null, overrideBatchId: null },
  { id: 6, date: '2026-06-28', order: '#PF-1755', customer: 'Derek Sims', product: 'PulseAim', amount: 699.00, code: 'PRIYA11', status: 'Approved', personalRate: 11, overrideRate: 0, personalBatchId: null, overrideBatchId: null },
  { id: 7, date: '2026-06-24', order: '#PF-1740', customer: 'Maya Ortiz', product: 'ShotPulse × 2', amount: 198.00, code: 'OMARD12', status: 'Approved', personalRate: 12, overrideRate: 2, personalBatchId: null, overrideBatchId: null },
  { id: 8, date: '2026-06-19', order: '#PF-1722', customer: 'Sam Whitfield', product: 'PulseAim Pro', amount: 1200.00, code: 'LENAF7', status: 'Approved', personalRate: 9, overrideRate: 2.5, personalBatchId: null, overrideBatchId: null },
  { id: 9, date: '2026-06-14', order: '#PF-1701', customer: 'Grace Kim', product: 'ShotPulse', amount: 99.00, code: 'MARCUS10', status: 'Approved', personalRate: 10, overrideRate: 0, personalBatchId: null, overrideBatchId: null },
  { id: 10, date: '2026-06-08', order: '#PF-1688', customer: 'Owen Park', product: 'PulseAim', amount: 699.00, code: 'DANA12', status: 'Approved', personalRate: 12, overrideRate: 0, personalBatchId: null, overrideBatchId: null },
  { id: 11, date: '2026-05-30', order: '#PF-1660', customer: 'Isla Novak', product: 'PulseAim Pro', amount: 1200.00, code: 'CASEY-N10', status: 'Approved', personalRate: 10, overrideRate: 3, personalBatchId: null, overrideBatchId: null },
  { id: 12, date: '2026-05-22', order: '#PF-1641', customer: 'Leo Bennett', product: 'ShotPulse × 3', amount: 297.00, code: 'JESSL9', status: 'Approved', personalRate: 9, overrideRate: 2.5, personalBatchId: null, overrideBatchId: null },
  { id: 13, date: '2026-05-15', order: '#PF-1619', customer: 'Ruth Alvarez', product: 'PulseAim', amount: 699.00, code: 'JORDAN9', status: 'On Hold', personalRate: 9, overrideRate: 0, personalBatchId: null, overrideBatchId: null },
  { id: 14, date: '2026-04-27', order: '#PF-1580', customer: 'Cole Bishop', product: 'ShotPulse', amount: 99.00, code: 'PRIYA11', status: 'Approved', personalRate: 11, overrideRate: 0, personalBatchId: null, overrideBatchId: null },
  { id: 15, date: '2026-04-11', order: '#PF-1554', customer: 'Ivy Chandler', product: 'PulseAim Pro', amount: 1200.00, code: 'MARCUS10', status: 'Approved', personalRate: 10, overrideRate: 0, personalBatchId: null, overrideBatchId: null },
];

const SEED_PAYOUTS = [
  { id: 1, batchLabel: 'May 2026', payeeId: 'marcus', personal: 210.40, override: 58.00, adjustment: 0, status: 'Paid', paidDate: 'May 31, 2026' },
  { id: 2, batchLabel: 'May 2026', payeeId: 'dana', personal: 167.88, override: 31.50, adjustment: 0, status: 'Paid', paidDate: 'May 31, 2026' },
  { id: 3, batchLabel: 'May 2026', payeeId: 'casey', personal: 144.00, override: 0, adjustment: 0, status: 'Paid', paidDate: 'May 31, 2026' },
  { id: 4, batchLabel: 'May 2026', payeeId: 'jess', personal: 98.10, override: 0, adjustment: 0, status: 'Paid', paidDate: 'May 31, 2026' },
  { id: 5, batchLabel: 'Jun 2026', payeeId: 'marcus', personal: 184.00, override: 66.30, adjustment: 0, status: 'Paid', paidDate: 'Jun 30, 2026' },
  { id: 6, batchLabel: 'Jun 2026', payeeId: 'dana', personal: 201.12, override: 0, adjustment: -9.00, status: 'Paid', paidDate: 'Jun 30, 2026' },
  { id: 7, batchLabel: 'Jun 2026', payeeId: 'priya', personal: 132.55, override: 24.10, adjustment: 0, status: 'Scheduled', paidDate: 'Jul 31, 2026' },
  { id: 8, batchLabel: 'Jun 2026', payeeId: 'ray', personal: 96.00, override: 0, adjustment: 0, status: 'Account Hold', paidDate: null },
  { id: 9, batchLabel: 'Jun 2026', payeeId: 'omar', personal: 118.80, override: 0, adjustment: 0, status: 'Pending Approval', paidDate: null },
  { id: 10, batchLabel: 'Jun 2026', payeeId: 'lena', personal: 63.70, override: 0, adjustment: 0, status: 'Pending Approval', paidDate: null },
];

export function AppProvider({ children }) {
  const [accounts, setAccounts] = useState(SEED_ACCOUNTS);
  const [sales, setSales] = useState(SEED_SALES);
  const [payouts, setPayouts] = useState(SEED_PAYOUTS);
  const [pendingAdjustments, setPendingAdjustments] = useState({});
  const [simulatedToday, setSimulatedTodayState] = useState(new Date());
  const [toasts, setToasts] = useState([]);
  const [nextSaleId, setNextSaleId] = useState(16);
  const [nextPayoutId, setNextPayoutId] = useState(11);
  const [batchCounter, setBatchCounter] = useState(0);

  const toast = useCallback(msg => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, msg }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3600);
  }, []);

  const setSimulatedToday = useCallback(dateValue => {
    if (!dateValue) return;
    const d = new Date(dateValue + 'T12:00:00');
    setSimulatedTodayState(d);
    toast(`Batch clock set to ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}.`);
  }, [toast]);

  const setAccountStatus = useCallback((id, status) => {
    setAccounts(prev => prev.map(a => (a.id === id ? { ...a, status } : a)));
    const a = accounts.find(x => x.id === id);
    if (a) {
      toast(`${a.name} set to ${status}${status === 'Hold' ? ' — will accrue but skip the next payout batch.' : '.'}`);
    }
  }, [accounts, toast]);

  const setSaleStatus = useCallback((id, status) => {
    setSales(prev => prev.map(s => (s.id === id ? { ...s, status } : s)));
    const s = sales.find(x => x.id === id);
    if (s) {
      toast(status === 'Refund Requested'
        ? `Refund requested for ${s.order}. Commission stays as-is until the refund is approved.`
        : `${s.order} status set to ${status}.`);
    }
  }, [sales, toast]);

  const rejectRefund = useCallback(id => {
    setSales(prev => prev.map(s => (s.id === id ? { ...s, status: 'Approved' } : s)));
    const s = sales.find(x => x.id === id);
    if (s) toast(`Refund request for ${s.order} rejected — sale restored to Approved.`);
  }, [sales, toast]);

  const approveRefund = useCallback(id => {
    const s = sales.find(x => x.id === id);
    if (!s) return;
    const wasPersonalBatched = !!s.personalBatchId;
    const wasOverrideBatched = !!s.overrideBatchId;
    const prevCommission = saleCommission(s); // still non-zero while status is 'Refund Requested'
    const payee = findAccountByCode(accounts, s.code);
    const owner = payee?.type === 'recruited' ? accounts.find(x => x.id === payee.recruitedBy) : null;

    setSales(prev => prev.map(x => {
      if (x.id !== id) return x;
      return {
        ...x,
        status: 'Refunded',
        personalBatchId: wasPersonalBatched ? null : x.personalBatchId,
        overrideBatchId: wasOverrideBatched ? null : x.overrideBatchId,
      };
    }));

    if (wasPersonalBatched || wasOverrideBatched) {
      setPendingAdjustments(prev => {
        const next = { ...prev };
        if (wasPersonalBatched && prevCommission.personal > 0 && payee) {
          next[payee.id] = (next[payee.id] || 0) - prevCommission.personal;
        }
        if (wasOverrideBatched && prevCommission.override > 0 && owner) {
          next[owner.id] = (next[owner.id] || 0) - prevCommission.override;
        }
        return next;
      });
      toast(`Refund approved for ${s.order}. A clawback adjustment was queued for the next payout batch.`);
    } else {
      toast(`Refund approved for ${s.order} — commission zeroed, it hadn't been batched yet.`);
    }
  }, [sales, accounts, toast]);

  const runPayoutBatch = useCallback(() => {
    const batchLabelDate = simulatedToday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const label = `Batch #${batchCounter + 1} · as of ${batchLabelDate.replace(/, \d{4}$/, '')}`;

    let created = 0;
    let notYetEligibleCount = 0;
    const newPayouts = [];
    const salePersonalBatchUpdates = {}; // saleId -> payoutId
    const saleOverrideBatchUpdates = {};
    const adjustmentsConsumed = new Set();
    let runningPayoutId = nextPayoutId;

    accounts.forEach(a => {
      const onHold = a.status === 'Hold' || a.status === 'Inactive';

      const ownCandidates = sales.filter(s => s.code === a.code && s.status === 'Approved' && !s.personalBatchId);
      const ownUnbatched = ownCandidates.filter(s => isPayoutEligible(s.date, simulatedToday));
      notYetEligibleCount += ownCandidates.length - ownUnbatched.length;
      const personal = ownUnbatched.reduce((sum, s) => sum + saleCommission(s).personal, 0);

      let override = 0, overrideUnbatched = [];
      if (a.type === 'primary') {
        const recruitCodes = accounts.filter(x => x.recruitedBy === a.id).map(r => r.code);
        const overrideCandidates = sales.filter(s => recruitCodes.includes(s.code) && s.status === 'Approved' && !s.overrideBatchId);
        overrideUnbatched = overrideCandidates.filter(s => isPayoutEligible(s.date, simulatedToday));
        notYetEligibleCount += overrideCandidates.length - overrideUnbatched.length;
        override = overrideUnbatched.reduce((sum, s) => sum + saleCommission(s).override, 0);
      }

      const adjustment = pendingAdjustments[a.id] || 0;
      if (personal === 0 && override === 0 && Math.abs(adjustment) < 0.005) return;

      const payoutId = runningPayoutId++;
      newPayouts.push({
        id: payoutId, batchLabel: label, payeeId: a.id,
        personal, override, adjustment,
        status: onHold ? 'Account Hold' : 'Pending Approval',
        paidDate: null,
      });
      adjustmentsConsumed.add(a.id);

      if (!onHold) {
        ownUnbatched.forEach(s => { salePersonalBatchUpdates[s.id] = payoutId; });
        overrideUnbatched.forEach(s => { saleOverrideBatchUpdates[s.id] = payoutId; });
      }
      created++;
    });

    if (created > 0) {
      setPayouts(prev => [...prev, ...newPayouts]);
      setSales(prev => prev.map(s => {
        if (salePersonalBatchUpdates[s.id] || saleOverrideBatchUpdates[s.id]) {
          return {
            ...s,
            personalBatchId: salePersonalBatchUpdates[s.id] || s.personalBatchId,
            overrideBatchId: saleOverrideBatchUpdates[s.id] || s.overrideBatchId,
          };
        }
        return s;
      }));
      setPendingAdjustments(prev => {
        const next = { ...prev };
        adjustmentsConsumed.forEach(id => { delete next[id]; });
        return next;
      });
      setNextPayoutId(runningPayoutId);
      setBatchCounter(c => c + 1);
    }

    if (created === 0 && notYetEligibleCount > 0) {
      toast(`Nothing to batch as of ${batchLabelDate} — ${notYetEligibleCount} approved sale${notYetEligibleCount === 1 ? '' : 's'} still within the 30-day/month-end wait.`);
    } else if (created === 0) {
      toast('Nothing to batch — no approved, unbatched, eligible commission or pending adjustments right now.');
    } else {
      let msg = `${label} created: ${created} payout line${created === 1 ? '' : 's'}.`;
      if (notYetEligibleCount > 0) msg += ` (${notYetEligibleCount} more sale${notYetEligibleCount === 1 ? '' : 's'} still waiting on eligibility.)`;
      toast(msg);
    }
  }, [accounts, sales, pendingAdjustments, simulatedToday, batchCounter, nextPayoutId, toast]);

  const approvePayout = useCallback(id => {
    const date = new Date();
    date.setDate(date.getDate() + 5);
    const paidDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    setPayouts(prev => prev.map(p => (p.id === id ? { ...p, status: 'Scheduled', paidDate } : p)));
    const p = payouts.find(x => x.id === id);
    if (p) toast(`Payout for ${findAccountByCode(accounts, p.payeeId)?.name || accounts.find(a => a.id === p.payeeId)?.name} approved — scheduled for ${paidDate}.`);
  }, [payouts, accounts, toast]);

  const markPaid = useCallback(id => {
    const paidDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    setPayouts(prev => prev.map(p => (p.id === id ? { ...p, status: 'Paid', paidDate } : p)));
    const p = payouts.find(x => x.id === id);
    const acc = p ? accounts.find(a => a.id === p.payeeId) : null;
    if (p && acc) toast(`Marked paid: ${acc.name}, $${(p.personal + p.override + p.adjustment).toFixed(2)}.`);
  }, [payouts, accounts, toast]);

  const saveAccount = useCallback(accountData => {
    setAccounts(prev => [...prev, accountData]);
    toast(`${accountData.name} added as ${accountData.type === 'primary' ? 'a Salesperson' : 'an Influencer'} (${accountData.code}).`);
  }, [toast]);

  const saveManualSale = useCallback(saleData => {
    const id = nextSaleId;
    setSales(prev => [...prev, { ...saleData, id }]);
    setNextSaleId(n => n + 1);
    toast(`Sale ${saleData.order} added for ${saleData.soldByName} ($${saleData.amount.toFixed(2)}, ${saleData.status}).`);
    return id;
  }, [nextSaleId, toast]);

  const value = {
    accounts, sales, payouts, pendingAdjustments, simulatedToday, toasts,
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