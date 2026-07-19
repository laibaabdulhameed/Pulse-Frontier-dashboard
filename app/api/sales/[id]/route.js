import { readData, writeData } from '../../../../lib/server/jsonStore';

const VALID_TRANSITIONS = {
  approved: ['return_window', 'on_hold', 'refund_requested'],
  return_window: ['approved', 'on_hold'],
  on_hold: ['approved', 'return_window'],
  refund_requested: ['refunded', 'approved'], // 'approved' here = the reject path
  refunded: [], // terminal — no transitions out
};

export async function PATCH(request, { params }) {
  const { id } = await params;
  const updates = await request.json();

  const sales = await readData('sales.json');
  const index = sales.findIndex(s => s.id === id);

  if (index === -1) {
    return Response.json({ error: `Sale "${id}" not found.` }, { status: 404 });
  }

  const current = sales[index];

  if (updates.status && updates.status !== current.status) {
    const allowed = VALID_TRANSITIONS[current.status] || [];
    if (!allowed.includes(updates.status)) {
      return Response.json(
        { error: `Cannot move a sale from "${current.status}" to "${updates.status}".` },
        { status: 400 }
      );
    }
  }

  sales[index] = { ...current, ...updates };
  await writeData('sales.json', sales);

  return Response.json(sales[index]);
}