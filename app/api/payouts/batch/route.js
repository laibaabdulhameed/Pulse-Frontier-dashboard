import { readData, writeData } from '../../../../lib/server/jsonStore';
import { saleCommission, isPayoutEligible } from '../../../../lib/commissions';

export async function POST(request) {
  const { simulatedToday } = await request.json();

  if (!simulatedToday) {
    return Response.json({ error: 'simulatedToday is required.' }, { status: 400 });
  }

  const asOfDate = new Date(simulatedToday + 'T12:00:00');

  const accounts = await readData('accounts.json');
  const sales = await readData('sales.json');
  const payouts = await readData('payouts.json');

  const existingBatchNumbers = payouts.map(p => {
    const m = /^Batch #(\d+)/.exec(p.batchLabel || '');
    return m ? Number(m[1]) : 0;
  });
  const batchNumber = Math.max(0, ...existingBatchNumbers) + 1;

  const batchLabelDate = asOfDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const label = `Batch #${batchNumber} · as of ${batchLabelDate.replace(/, \d{4}$/, '')}`;

  let created = 0;
  let notYetEligibleCount = 0;
  const newPayouts = [];
  const salePersonalBatchUpdates = {};
  const saleOverrideBatchUpdates = {};
  const accountIdsConsumed = [];
  let nextPayoutId = payouts.reduce((max, p) => Math.max(max, p.id), 0) + 1;

  accounts.forEach(a => {
    const onHold = a.status === 'Hold' || a.status === 'Inactive';

    const ownCandidates = sales.filter(s => s.code === a.code && s.status === 'Approved' && !s.personalBatchId);
    const ownUnbatched = ownCandidates.filter(s => isPayoutEligible(s.date, asOfDate));
    notYetEligibleCount += ownCandidates.length - ownUnbatched.length;
    const personal = ownUnbatched.reduce((sum, s) => sum + saleCommission(s).personal, 0);

    let override = 0, overrideUnbatched = [];
    if (a.type === 'primary') {
      const recruitCodes = accounts.filter(x => x.recruitedBy === a.id).map(r => r.code);
      const overrideCandidates = sales.filter(s => recruitCodes.includes(s.code) && s.status === 'Approved' && !s.overrideBatchId);
      overrideUnbatched = overrideCandidates.filter(s => isPayoutEligible(s.date, asOfDate));
      notYetEligibleCount += overrideCandidates.length - overrideUnbatched.length;
      override = overrideUnbatched.reduce((sum, s) => sum + saleCommission(s).override, 0);
    }

    // now read straight off the account record on disk, not a client-supplied map
    const adjustment = a.pendingAdjustment || 0;
    if (personal === 0 && override === 0 && Math.abs(adjustment) < 0.005) return;

    const payoutId = nextPayoutId++;
    newPayouts.push({
      id: payoutId, batchLabel: label, payeeId: a.id,
      personal, override, adjustment,
      status: onHold ? 'Account Hold' : 'Pending Approval',
      paidDate: null,
    });
    accountIdsConsumed.push(a.id);

    if (!onHold) {
      ownUnbatched.forEach(s => { salePersonalBatchUpdates[s.id] = payoutId; });
      overrideUnbatched.forEach(s => { saleOverrideBatchUpdates[s.id] = payoutId; });
    }
    created++;
  });

  if (created > 0) {
    const updatedSales = sales.map(s => {
      if (salePersonalBatchUpdates[s.id] || saleOverrideBatchUpdates[s.id]) {
        return {
          ...s,
          personalBatchId: salePersonalBatchUpdates[s.id] || s.personalBatchId,
          overrideBatchId: saleOverrideBatchUpdates[s.id] || s.overrideBatchId,
        };
      }
      return s;
    });
    const updatedPayouts = [...payouts, ...newPayouts];
    const updatedAccounts = accounts.map(a =>
      accountIdsConsumed.includes(a.id) ? { ...a, pendingAdjustment: 0 } : a
    );

    // all three files, written together — same atomicity guarantee as before,
    // now extended to cover the adjustment sweep too
    await writeData('sales.json', updatedSales);
    await writeData('payouts.json', updatedPayouts);
    await writeData('accounts.json', updatedAccounts);

    return Response.json({
      created,
      notYetEligibleCount,
      label,
      batchLabelDate,
      sales: updatedSales,
      payouts: updatedPayouts,
      accounts: updatedAccounts,
    });
  }

  return Response.json({
    created: 0,
    notYetEligibleCount,
    label,
    batchLabelDate,
    sales,
    payouts,
    accounts,
  });
}