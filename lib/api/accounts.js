

export async function getAccounts() {
    const res = await fetch('/api/accounts');
    if (!res.ok) throw new Error('Failed to load accounts.');
    return res.json();
  }
  
  export async function createAccount(accountData) {
    const res = await fetch('/api/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(accountData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create account.');
    return data;
  }
  
  export async function updateAccount(id, updates) {
    const res = await fetch(`/api/accounts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update account.');
    return data;
  }

  export async function adjustPendingAdjustment(id, delta) {
    const res = await fetch(`/api/accounts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pendingAdjustmentDelta: delta }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to queue adjustment.');
    return data;
  }