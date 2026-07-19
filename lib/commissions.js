import { findAccountByCode } from './accounts';
/**
 * Commission for a single sale, using its own snapshotted rates.
 * Refunded sales always pay $0 — the snapshotted rates stay on the
 * record for history, but they're irrelevant once refunded.
 */
export function saleCommission(sale) {
    if (sale.status === 'Refunded') return { personal: 0, override: 0 };
    const personal = sale.amount * (sale.personalRate / 100);
    const override = sale.amount * (sale.overrideRate / 100);
    return { personal, override };
  }
  
  /**
   * Eligibility: 30 days after the sale date, rounded FORWARD to that
   * month's end. e.g. sold 3/10 -> +30 days = 4/9 -> rounds to 4/30.
   */
  export function payoutEligibleDate(saleDateISO) {
    const d = new Date(saleDateISO + 'T12:00:00');
    d.setDate(d.getDate() + 30);
    return new Date(d.getFullYear(), d.getMonth() + 1, 0); // last day of that month
  }
  
  /**
   * @param {string} saleDateISO
   * @param {Date} asOfDate - the "batch as of" date (was the `simulatedToday` global)
   */
  export function isPayoutEligible(saleDateISO, asOfDate) {
    const elig = payoutEligibleDate(saleDateISO);
    const asOf = new Date(asOfDate.getFullYear(), asOfDate.getMonth(), asOfDate.getDate());
    return asOf >= elig;
  }
  
  /**
   * Rolls up an account's own sales + (if primary) their recruited
   * influencers' sales into credited totals and unpaid-owed commission.
   *
   * Takes `accounts` and `sales` as explicit params instead of closing
   * over module-level globals, so this stays callable from a component,
   * a Context reducer, or (later) an API route without changes.
   *
   * @param {object} a - the account to compute totals for
   * @param {object[]} accounts - full accounts list (to find recruits)
   * @param {object[]} sales - full sales list
   * @param {Record<string, number>} pendingAdjustments - payeeId -> running $ total
   */
  export function computeAccountTotals(a, accounts, sales, pendingAdjustments = {}) {
    const ownSales = sales.filter(s => s.code === a.code && s.status === 'Approved');
    const ownAmount = ownSales.reduce((sum, s) => sum + s.amount, 0);
  
    let influencerAmount = 0;
    if (a.type === 'primary') {
      const recruits = accounts.filter(x => x.recruitedBy === a.id);
      recruits.forEach(r => {
        const rSales = sales.filter(s => s.code === r.code && s.status === 'Approved');
        influencerAmount += rSales.reduce((sum, s) => sum + s.amount, 0);
      });
    }
  
    const ownUnpaid = sales
      .filter(s => s.code === a.code && s.status === 'Approved' && !s.personalBatchId)
      .reduce((sum, s) => sum + saleCommission(s).personal, 0);
  
    const overrideUnpaid = a.type === 'primary'
      ? sales
          .filter(s => {
            const owner = findAccountByCode(accounts, s.code);
            return owner?.recruitedBy === a.id && s.status === 'Approved' && !s.overrideBatchId;
          })
          .reduce((sum, s) => sum + saleCommission(s).override, 0)
      : 0;
  
    const earnedUnpaid = ownUnpaid + overrideUnpaid;
  
    return {
      ownAmount,
      influencerAmount,
      creditedAmount: ownAmount + influencerAmount,
      unpaidOwed: earnedUnpaid + (pendingAdjustments[a.id] || 0),
    };
  }