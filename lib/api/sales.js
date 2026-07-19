export async function getSales() {
    const res = await fetch('/api/sales');
    if (!res.ok) throw new Error('Failed to load sales.');
    return res.json();
  }
  
  export async function createSale(saleData) {
    const res = await fetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(saleData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create sale.');
    return data;
  }
  
  export async function updateSale(id, updates) {
    const res = await fetch(`/api/sales/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update sale.');
    return data;
  }