import { readData, writeData } from '../../../lib/server/jsonStore';

export async function GET() {
  const payouts = await readData('payouts.json');
  return Response.json(payouts);
}

export async function POST(request) {
  const newPayout = await request.json();

  if (!newPayout.batchLabel || !newPayout.payeeId || !newPayout.status) {
    return Response.json({ error: 'batchLabel, payeeId, and status are required.' }, { status: 400 });
  }

  const payouts = await readData('payouts.json');
  const nextId = payouts.reduce((max, p) => Math.max(max, p.id), 0) + 1;

  const payout = {
    id: nextId,
    batchLabel: newPayout.batchLabel,
    payeeId: newPayout.payeeId,
    personal: newPayout.personal ?? 0,
    override: newPayout.override ?? 0,
    adjustment: newPayout.adjustment ?? 0,
    status: newPayout.status,
    paidDate: newPayout.paidDate ?? null,
  };

  payouts.push(payout);
  await writeData('payouts.json', payouts);

  return Response.json(payout, { status: 201 });
}