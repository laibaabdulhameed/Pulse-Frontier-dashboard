export async function getPayouts() {
  const res = await fetch('/api/payouts');
  if (!res.ok) throw new Error('Failed to load payouts.');
  return res.json();
}

export async function updatePayout(id, updates) {
  const res = await fetch(`/api/payouts/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update payout.');
  return data;
}

export async function runPayoutBatch(simulatedToday) {
  const res = await fetch('/api/payouts/batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ simulatedToday }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to run payout batch.');
  return data;
}