// app/api/payouts/route.js
import { readData } from '../../../lib/server/jsonStore';

export async function GET() {
  const [batches, lines] = await Promise.all([
    readData('payout_batches.json'),
    readData('payout_lines.json'),
  ]);

  const batchById = Object.fromEntries(batches.map(b => [b.id, b]));

  const joined = lines.map(line => ({
    ...line,
    batch_label: batchById[line.batch_id]?.label || null,
    batch_as_of_date: batchById[line.batch_id]?.as_of_date || null,
  }));

  return Response.json(joined);
}