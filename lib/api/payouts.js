// lib/api/payouts.js

const STATUS_TO_UI = {
  pending_approval: 'Pending Approval',
  scheduled: 'Scheduled',
  paid: 'Paid',
  account_hold: 'Account Hold',
};

const STATUS_TO_API = {
  'Pending Approval': 'pending_approval',
  'Scheduled': 'scheduled',
  'Paid': 'paid',
  'Account Hold': 'account_hold',
};

function fromApi(line) {
  return {
    id: line.id,
    batchLabel: line.batch_label,
    batchAsOfDate: line.batch_as_of_date,
    payeeId: line.payee_id,
    personal: line.personal_amount,
    override: line.override_amount,
    adjustment: line.adjustment_amount,
    status: STATUS_TO_UI[line.status] || line.status,
    paidDate: line.paid_date,
  };
}

function toApi(updates) {
  const mapped = {};
  if ('status' in updates) mapped.status = STATUS_TO_API[updates.status] || updates.status;
  if ('paidDate' in updates) mapped.paid_date = updates.paidDate;
  return mapped;
}

export async function getPayouts() {
  const res = await fetch('/api/payouts');
  if (!res.ok) throw new Error('Failed to load payouts.');
  const data = await res.json();
  return data.map(fromApi);
}

export async function updatePayout(id, updates) {
  const res = await fetch(`/api/payouts/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toApi(updates)),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update payout.');
  return fromApi(data);
}

export async function runPayoutBatch(simulatedToday) {
  const res = await fetch('/api/payouts/batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ simulatedToday }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to run payout batch.');
  return data; // batch route's response shape — decided when we write that route next
}