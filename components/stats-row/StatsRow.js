
'use client';

import { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { computeAccountTotals } from '../../lib/commissions';
import { money } from '../../lib/format';
import styles from './StatsRow.module.css';

export default function StatsRow() {
  const { accounts, sales, payouts, pendingAdjustments } = useApp();

  const stats = useMemo(() => {
    const activePrimaries = accounts.filter(a => a.type === 'primary').length;
    const activeRecruits = accounts.filter(a => a.type === 'recruited').length;
    const totalActive = accounts.filter(a => a.status === 'Active').length;

    const notRefunded = sales.filter(s => s.status !== 'Refunded');
    const salesThisCycle = notRefunded.reduce((sum, s) => sum + s.amount, 0);
    const ordersThisCycle = notRefunded.length;

    const pendingCommission = accounts.reduce(
      (sum, a) => sum + computeAccountTotals(a, accounts, sales, pendingAdjustments).unpaidOwed,
      0
    );

    const paidThisSession = payouts
      .filter(p => p.status === 'Paid')
      .reduce((sum, p) => sum + p.personal + p.override + p.adjustment, 0);

    return { activePrimaries, activeRecruits, totalActive, salesThisCycle, ordersThisCycle, pendingCommission, paidThisSession };
  }, [accounts, sales, payouts, pendingAdjustments]);

  return (
    <div className={styles.stats}>
      <div className={styles.stat}>
        <div className={styles.label}>Active Accounts</div>
        <div className={styles.value}>{stats.totalActive}</div>
        <div className={styles.sub}>{stats.activePrimaries} salespeople · {stats.activeRecruits} influencers</div>
      </div>
      <div className={styles.stat}>
        <div className={styles.label}>Sales This Cycle</div>
        <div className={styles.value}>{money(stats.salesThisCycle)}</div>
        <div className={styles.sub}>{stats.ordersThisCycle} completed orders</div>
      </div>
      <div className={styles.stat}>
        <div className={styles.label}>Commission Pending</div>
        <div className={styles.value}>{money(stats.pendingCommission)}</div>
        <div className={`${styles.sub} ${styles.neutral}`}>approved, not yet batched</div>
      </div>
      <div className={styles.stat}>
        <div className={styles.label}>Paid (this session)</div>
        <div className={styles.value}>{money(stats.paidThisSession)}</div>
        <div className={`${styles.sub} ${styles.neutral}`}>all salespeople</div>
      </div>
    </div>
  );
}