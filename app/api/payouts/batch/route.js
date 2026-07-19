import { readData, writeData } from '../../../../lib/server/jsonStore';
import { isPayoutEligible } from '../../../../lib/commissions';
import { randomUUID } from 'crypto';

const STATUS_TO_UI = {
  pending_approval: 'Pending Approval',
  scheduled: 'Scheduled',
  paid: 'Paid',
  account_hold: 'Account Hold',
};

function lineToUi(line, batch) {
  return {
    id: line.id,
    batchLabel: batch?.label || null,
    batchAsOfDate: batch?.as_of_date || null,
    payeeId: line.payee_id,
    personal: line.personal_amount,
    override: line.override_amount,
    adjustment: line.adjustment_amount,
    status: STATUS_TO_UI[line.status] || line.status,
    paidDate: line.paid_date,
  };
}

function rawSaleCommission(sale) {
  if (sale.status === 'refunded') return { personal: 0, override: 0 };
  const personal = sale.amount * (sale.personal_rate_snap / 100);
  const override = sale.amount * (sale.override_rate_snap / 100);
  return { personal, override };
}

export async function POST(request) {
  const { simulatedToday } = await request.json();

  if (!simulatedToday) {
    return Response.json({ error: 'simulatedToday is required.' }, { status: 400 });
  }

  const asOfDate = new Date(simulatedToday + 'T12:00:00');

  const accounts = await readData('accounts.json');
  const sales = await readData('sales.json');
  const batches = await readData('payout_batches.json');
  const lines = await readData('payout_lines.json');
  const adjustments = await readData('adjustments.json');

  const batchNumbers = batches.map(b => {
    const m = /^Batch #(\d+)/.exec(b.label || '');
    return m ? Number(m[1]) : 0;
  });
  const batchNumber = Math.max(0, ...batchNumbers) + 1;

  const batchLabelDate = asOfDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const label = `Batch #${batchNumber} · as of ${batchLabelDate.replace(/, \d{4}$/, '')}`;

  let created = 0;
  let notYetEligibleCount = 0;
  const newLines = [];
  const salePersonalBatchUpdates = {};
  const saleOverrideBatchUpdates = {};
  const consumedAdjustmentIds = new Set();

  accounts.forEach(a => {
    const onHold = a.status === 'hold' || a.status === 'inactive';

    const ownCandidates = sales.filter(s => s.account_id === a.id && s.status === 'approved' && !s.personal_batch_id);
    const ownUnbatched = ownCandidates.filter(s => isPayoutEligible(s.sale_date, asOfDate));
    notYetEligibleCount += ownCandidates.length - ownUnbatched.length;
    const personal = ownUnbatched.reduce((sum, s) => sum + rawSaleCommission(s).personal, 0);

    let override = 0, overrideUnbatched = [];
    if (a.type === 'salesperson') {
      const recruitIds = accounts.filter(x => x.recruited_by === a.id).map(r => r.id);
      const overrideCandidates = sales.filter(s => recruitIds.includes(s.account_id) && s.status === 'approved' && !s.override_batch_id);
      overrideUnbatched = overrideCandidates.filter(s => isPayoutEligible(s.sale_date, asOfDate));
      notYetEligibleCount += overrideCandidates.length - overrideUnbatched.length;
      override = overrideUnbatched.reduce((sum, s) => sum + rawSaleCommission(s).override, 0);
    }

    // sum every unconsumed adjustment row for this payee — could be
    // zero, one, or several separate refund events stacked up
    const payeeAdjustments = adjustments.filter(adj => adj.payee_id === a.id && adj.consumed_in == null);
    const adjustment = payeeAdjustments.reduce((sum, adj) => sum + adj.amount, 0);

    if (personal === 0 && override === 0 && Math.abs(adjustment) < 0.005) return;

    const lineId = randomUUID();
    newLines.push({
      id: lineId,
      batch_id: null,
      payee_id: a.id,
      personal_amount: personal,
      override_amount: override,
      adjustment_amount: adjustment,
      status: onHold ? 'account_hold' : 'pending_approval',
      paid_date: null,
    });

    payeeAdjustments.forEach(adj => consumedAdjustmentIds.add(adj.id));

    if (!onHold) {
      ownUnbatched.forEach(s => { salePersonalBatchUpdates[s.id] = lineId; });
      overrideUnbatched.forEach(s => { saleOverrideBatchUpdates[s.id] = lineId; });
    }
    created++;
  });

  if (created === 0) {
    return Response.json({
      created: 0,
      notYetEligibleCount,
      label,
      batchLabelDate,
      sales,
      payouts: lines.map(l => lineToUi(l, batches.find(b => b.id === l.batch_id))),
      accounts,
      adjustments: adjustments.map(adj => ({
        id: adj.id, payeeId: adj.payee_id, sourceSaleId: adj.source_sale_id,
        amount: adj.amount, reason: adj.reason, consumedIn: adj.consumed_in,
      })),
    });
  }

  const newBatch = { id: randomUUID(), label, as_of_date: simulatedToday, created_at: new Date().toISOString() };
  newLines.forEach(l => { l.batch_id = newBatch.id; });

  const updatedSales = sales.map(s => {
    if (salePersonalBatchUpdates[s.id] || saleOverrideBatchUpdates[s.id]) {
      return {
        ...s,
        personal_batch_id: salePersonalBatchUpdates[s.id] || s.personal_batch_id,
        override_batch_id: saleOverrideBatchUpdates[s.id] || s.override_batch_id,
      };
    }
    return s;
  });

  // stamp consumed_in on every adjustment row swept into this batch —
  // the audit trail: this dollar amount, from this refund, landed here
  const updatedAdjustments = adjustments.map(adj => {
    if (consumedAdjustmentIds.has(adj.id)) {
      const line = newLines.find(l => l.payee_id === adj.payee_id);
      return { ...adj, consumed_in: line?.id || null };
    }
    return adj;
  });

  const updatedBatches = [...batches, newBatch];
  const updatedLines = [...lines, ...newLines];

  await writeData('sales.json', updatedSales);
  await writeData('payout_batches.json', updatedBatches);
  await writeData('payout_lines.json', updatedLines);
  await writeData('adjustments.json', updatedAdjustments);

  const batchById = Object.fromEntries(updatedBatches.map(b => [b.id, b]));

  return Response.json({
    created,
    notYetEligibleCount,
    label,
    batchLabelDate,
    sales: updatedSales,
    payouts: updatedLines.map(l => lineToUi(l, batchById[l.batch_id])),
    accounts, // unchanged now — accounts no longer store pendingAdjustment
    adjustments: updatedAdjustments.map(adj => ({
      id: adj.id, payeeId: adj.payee_id, sourceSaleId: adj.source_sale_id,
      amount: adj.amount, reason: adj.reason, consumedIn: adj.consumed_in,
    })),
  });
}