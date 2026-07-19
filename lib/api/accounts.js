function fromApi(account) {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    type: account.type === 'salesperson' ? 'primary' : 'recruited',
    code: account.code,
    rate: account.personal_rate,
    overrideRate: account.override_rate,
    discountRate: account.discount_rate,
    recruitedBy: account.recruited_by,
    status: toDisplayStatus(account.status),
    pendingAdjustment: account.pendingAdjustment || 0,
  };
}

function toApi(account) {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    type: account.type === 'primary' ? 'salesperson' : 'influencer',
    code: account.code,
    personal_rate: account.rate,
    override_rate: account.overrideRate,
    discount_rate: account.discountRate,
    recruited_by: account.recruitedBy,
    status: toApiStatus(account.status),
  };
}

function toDisplayStatus(status) {
  const map = { active: 'Active', pending_setup: 'Pending Setup', hold: 'Hold', inactive: 'Inactive' };
  return map[status] || status;
}

function toApiStatus(status) {
  const map = { Active: 'active', 'Pending Setup': 'pending_setup', Hold: 'hold', Inactive: 'inactive' };
  return map[status] || status;
}

export async function getAccounts() {
  const res = await fetch('/api/accounts');
  if (!res.ok) throw new Error('Failed to load accounts.');
  const data = await res.json();
  return data.map(fromApi);
}

export async function createAccount(accountData) {
  const res = await fetch('/api/accounts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toApi(accountData)),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create account.');
  return fromApi(data);
}

export async function updateAccount(id, updates) {
  const apiUpdates = {};
  if (updates.status != null) apiUpdates.status = toApiStatus(updates.status);
  if (updates.rate != null) apiUpdates.personal_rate = updates.rate;
  if (updates.overrideRate != null) apiUpdates.override_rate = updates.overrideRate;
  if (updates.discountRate != null) apiUpdates.discount_rate = updates.discountRate;

  const res = await fetch(`/api/accounts/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(apiUpdates),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update account.');
  return fromApi(data);
}

export async function adjustPendingAdjustment(id, delta) {
  const res = await fetch(`/api/accounts/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pendingAdjustmentDelta: delta }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to queue adjustment.');
  return fromApi(data);
}

