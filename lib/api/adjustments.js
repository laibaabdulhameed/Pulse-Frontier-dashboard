function fromApi(adj) {
    return {
      id: adj.id,
      payeeId: adj.payee_id,
      sourceSaleId: adj.source_sale_id,
      amount: adj.amount,
      reason: adj.reason,
      consumedIn: adj.consumed_in,
    };
  }
  
  export async function getAdjustments() {
    const res = await fetch('/api/adjustments');
    if (!res.ok) throw new Error('Failed to load adjustments.');
    const data = await res.json();
    return data.map(fromApi);
  }
  
  export async function createAdjustment({ payeeId, sourceSaleId, amount, reason }) {
    const res = await fetch('/api/adjustments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payee_id: payeeId,
        source_sale_id: sourceSaleId,
        amount,
        reason,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create adjustment.');
    return fromApi(data);
  }