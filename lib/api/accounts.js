// lib/api/accounts.js
import { apiFetch } from './config';

function fromApi(a) {
  return {
    id: a.id,
    name: a.name,
    email: a.email,
    type: a.type === 'salesperson' ? 'primary' : 'recruited',
    code: a.code,
    rate: a.personal_rate,
    overrideRate: a.override_rate,
    discountRate: a.discount_rate,
    recruitedBy: a.recruited_by,
    status: toDisplayStatus(a.status),
  };
}

function toApi(a) {
  return {
    name: a.name,
    email: a.email,
    type: a.type === 'primary' ? 'salesperson' : 'influencer',
    code: a.code,
    personal_rate: a.rate,
    override_rate: a.overrideRate,
    discount_rate: a.discountRate,
    recruited_by: a.recruitedBy,
    status: toApiStatus(a.status),
  };
}

function toDisplayStatus(s) {
  return { active: 'Active', pending_setup: 'Pending Setup', hold: 'Hold', inactive: 'Inactive' }[s] || s;
}
function toApiStatus(s) {
  return { Active: 'active', 'Pending Setup': 'pending_setup', Hold: 'hold', Inactive: 'inactive' }[s] || s;
}

export async function getAccounts() {
  const data = await apiFetch('/accounts');
  return data.map(fromApi);
}

export async function createAccount(accountData) {
  const data = await apiFetch('/accounts', { method: 'POST', body: JSON.stringify(toApi(accountData)) });
  return fromApi(data);
}

export async function updateAccount(id, updates) {
  const apiUpdates = {};
  if (updates.status != null) apiUpdates.status = toApiStatus(updates.status);
  if (updates.rate != null) apiUpdates.personal_rate = updates.rate;
  if (updates.overrideRate != null) apiUpdates.override_rate = updates.overrideRate;
  if (updates.discountRate != null) apiUpdates.discount_rate = updates.discountRate;

  const data = await apiFetch(`/accounts/${id}`, { method: 'PATCH', body: JSON.stringify(apiUpdates) });
  return fromApi(data);
}