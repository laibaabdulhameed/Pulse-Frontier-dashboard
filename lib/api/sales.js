// lib/api/sales.js
import { getAccounts } from './accounts';

function statusToApi(status) {
  const map = {
    'Approved': 'approved',
    'Return Window': 'return_window',
    'On Hold': 'on_hold',
    'Refund Requested': 'refund_requested',
    'Refunded': 'refunded',
  };
  return map[status] || status;
}

function statusFromApi(status) {
  const map = {
    approved: 'Approved',
    return_window: 'Return Window',
    on_hold: 'On Hold',
    refund_requested: 'Refund Requested',
    refunded: 'Refunded',
  };
  return map[status] || status;
}

function fromApi(sale, accounts) {
  const account = accounts.find(a => a.id === sale.account_id);
  return {
    id: sale.id,
    date: sale.sale_date,
    order: sale.order_number,
    customer: sale.customer_name,
    product: sale.product,
    amount: sale.amount,
    code: account ? account.code : sale.account_id,
    status: statusFromApi(sale.status),
    personalRate: sale.personal_rate_snap,
    overrideRate: sale.override_rate_snap,
    personalBatchId: sale.personal_batch_id,
    overrideBatchId: sale.override_batch_id,
  };
}

function toApi(sale, accounts) {
  const account = accounts.find(a => a.code === sale.code);
  return {
    sale_date: sale.date,
    order_number: sale.order,
    customer_name: sale.customer,
    product: sale.product,
    amount: sale.amount,
    account_id: account ? account.id : sale.code,
    status: statusToApi(sale.status),
    personal_rate_snap: sale.personalRate,
    override_rate_snap: sale.overrideRate,
  };
}

export async function getSales() {
  const [res, accounts] = await Promise.all([
    fetch('/api/sales'),
    getAccounts(),
  ]);
  if (!res.ok) throw new Error('Failed to load sales.');
  const data = await res.json();
  return data.map(s => fromApi(s, accounts));
}

export async function createSale(saleData) {
  const accounts = await getAccounts();
  const res = await fetch('/api/sales', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toApi(saleData, accounts)),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create sale.');
  return fromApi(data, accounts);
}

export async function updateSale(id, updates) {
  const apiUpdates = {};
  if (updates.status != null) apiUpdates.status = statusToApi(updates.status);
  if (updates.personalBatchId !== undefined) apiUpdates.personal_batch_id = updates.personalBatchId;
  if (updates.overrideBatchId !== undefined) apiUpdates.override_batch_id = updates.overrideBatchId;

  const res = await fetch(`/api/sales/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(apiUpdates),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update sale.');

  // updateSale doesn't create/rename accounts, so a fresh accounts fetch
  // isn't strictly required here — but fromApi needs it to resolve `code`
  const accounts = await getAccounts();
  return fromApi(data, accounts);
}