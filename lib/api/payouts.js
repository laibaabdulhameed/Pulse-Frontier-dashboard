// lib/api/payouts.js
import { apiFetch } from './config';
import { getAccounts } from './accounts';

function statusFromApi(s) {
  return { pending_approval: 'Pending Approval', scheduled: 'Scheduled', paid: 'Paid', account_hold: 'Account Hold' }[s] || s;
}
function statusToApi(s) {
  return { 'Pending Approval': 'pending_approval', Scheduled: 'scheduled', Paid: 'paid', 'Account Hold': 'account_hold' }[s] || s;
}

function fromApi(line) {
  return {
    id: line.id,
    batchLabel: line.batch_label,
    payeeId: line.payee_id,
    personal: line.personal_amount,
    override: line.override_amount,
    adjustment: line.adjustment_amount,
    status: statusFromApi(line.status),
    paidDate: line.paid_date,
  };
}

export async function getPayouts() {
  const data = await apiFetch('/payout-lines');
  return data.map(fromApi);
}

export async function updatePayout(id, updates) {
  const apiUpdates = {};
  if (updates.status != null) apiUpdates.status = statusToApi(updates.status);
  if (updates.paidDate != null) apiUpdates.paid_date = updates.paidDate;

  const data = await apiFetch(`/payout-lines/${id}`, { method: 'PATCH', body: JSON.stringify(apiUpdates) });
  return fromApi(data);
}

// ASSUMPTION, unverified against a real backend: the batch endpoint returns
// { batch: {...}, lines: [...] } — the new lines created by this run.
// AppContext still needs full sales/accounts, so we re-fetch those after.
export async function runPayoutBatch(asOfDateISO) {
  const result = await apiFetch('/payout-batches/run', {
    method: 'POST',
    body: JSON.stringify({ as_of_date: asOfDateISO }),
  });
  return {
    createdLines: (result.lines || []).map(fromApi),
    batchLabel: result.batch?.label,
  };
}