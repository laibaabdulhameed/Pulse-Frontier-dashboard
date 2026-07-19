// app/api/payouts/[id]/route.js
import { readData, writeData } from '../../../../lib/server/jsonStore';

export async function PATCH(request, { params }) {
  const { id } = await params;
  const updates = await request.json();

  const lines = await readData('payout_lines.json');
  const index = lines.findIndex(l => l.id === id);

  if (index === -1) {
    return Response.json({ error: `Payout line "${id}" not found.` }, { status: 404 });
  }

  lines[index] = { ...lines[index], ...updates };
  await writeData('payout_lines.json', lines);

  const batches = await readData('payout_batches.json');
  const batch = batches.find(b => b.id === lines[index].batch_id);

  return Response.json({
    ...lines[index],
    batch_label: batch?.label || null,
    batch_as_of_date: batch?.as_of_date || null,
  });
}