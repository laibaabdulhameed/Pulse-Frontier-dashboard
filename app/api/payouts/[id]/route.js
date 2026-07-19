import { readData, writeData } from '../../../../lib/server/jsonStore';

export async function PATCH(request, { params }) {
  const { id } = await params;
  const payoutId = Number(id);
  const updates = await request.json();

  const payouts = await readData('payouts.json');
  const index = payouts.findIndex(p => p.id === payoutId);

  if (index === -1) {
    return Response.json({ error: `Payout "${id}" not found.` }, { status: 404 });
  }

  payouts[index] = { ...payouts[index], ...updates };
  await writeData('payouts.json', payouts);

  return Response.json(payouts[index]);
}