// lib/api/sales.js
import { apiFetch } from './config';
import { getAccounts } from './accounts';

function statusToApi(s) {
  return {
    'Approved': 'approved', 'Return Window': 'return_window', 'On Hold': 'on_hold',
    'Refund Requested': 'refund_requested', 'Refunded': 'refunded',
  }[s] || s;
}
function statusFromApi(s) {
  return {
    approved: 'Approved', return_window: 'Return Window', on_hold: 'On Hold',
    refund_requested: 'Refund Requested', refunded: 'Refunded',
  }[s] || s;
}

function fromApi(s, accounts) {
  const account = accounts.find(a => a.id === s.account_id);
  return {
    id: s.id,
    date: s.sale_date,
    order: s.order_number,
    customer: s.customer_name,
    product: s.product,
    amount: s.amount,
    code: account ? account.code : s.account_id,
    status: statusFromApi(s.status),
    personalRate: s.personal_rate_snap,
    overrideRate: s.override_rate_snap,
    personalBatchId: s.personal_batch_id,
    overrideBatchId: s.override_batch_id,
  };
}

function toApi(s, accounts) {
  const account = accounts.find(a => a.code === s.code);
  return {
    sale_date: s.date,
    order_number: s.order,
    customer_name: s.customer,
    product: s.product,
    amount: s.amount,
    account_id: account ? account.id : s.code,
    status: statusToApi(s.status || 'Approved'),
  };
}

export async function getSales() {
  const [data, accounts] = await Promise.all([apiFetch('/sales'), getAccounts()]);
  return data.map(s => fromApi(s, accounts));
}

export async function createSale(saleData) {
  const accounts = await getAccounts();
  const data = await apiFetch('/sales', { method: 'POST', body: JSON.stringify(toApi(saleData, accounts)) });
  return fromApi(data, accounts);
}

export async function updateSale(id, updates) {
  const apiUpdates = {};
  if (updates.status != null) apiUpdates.status = statusToApi(updates.status);

  const data = await apiFetch(`/sales/${id}`, { method: 'PATCH', body: JSON.stringify(apiUpdates) });
  const accounts = await getAccounts();
  return fromApi(data, accounts);
}

// separate endpoint per schema doc step 5 — not a plain status PATCH
export async function approveRefundApi(id) {
  const data = await apiFetch(`/sales/${id}/approve-refund`, { method: 'POST' });
  const accounts = await getAccounts();
  return fromApi(data, accounts);
}