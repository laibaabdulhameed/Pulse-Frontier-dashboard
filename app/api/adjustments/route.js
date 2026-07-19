import { readData, writeData } from '../../../lib/server/jsonStore';
import { randomUUID } from 'crypto';

export async function GET() {
  const adjustments = await readData('adjustments.json');
  return Response.json(adjustments);
}

export async function POST(request) {
  const newAdjustment = await request.json();

  if (!newAdjustment.payee_id || newAdjustment.amount == null || !newAdjustment.reason) {
    return Response.json({ error: 'payee_id, amount, and reason are required.' }, { status: 400 });
  }

  const adjustments = await readData('adjustments.json');

  const adjustment = {
    id: randomUUID(),
    payee_id: newAdjustment.payee_id,
    source_sale_id: newAdjustment.source_sale_id || null,
    amount: newAdjustment.amount,
    reason: newAdjustment.reason,
    consumed_in: null,
    created_at: new Date().toISOString(),
  };

  adjustments.push(adjustment);
  await writeData('adjustments.json', adjustments);

  return Response.json(adjustment, { status: 201 });
}