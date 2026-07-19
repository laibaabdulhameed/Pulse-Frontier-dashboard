import { readData, writeData } from '../../../../lib/server/jsonStore';

export async function PATCH(request, { params }) {
  const { id } = await params;
  const updates = await request.json();

  const accounts = await readData('accounts.json');
  const index = accounts.findIndex(a => a.id === id);

  if (index === -1) {
    return Response.json({ error: `Account "${id}" not found.` }, { status: 404 });
  }

  // pendingAdjustmentDelta is a special key: apply it as an atomic
  // increment against the value on disk right now, rather than the
  // client sending an absolute number computed from a possibly-stale
  // read. Everything else in `updates` still merges normally.
  const { pendingAdjustmentDelta, ...directUpdates } = updates;
  const current = accounts[index];
  const nextPendingAdjustment = pendingAdjustmentDelta != null
    ? (current.pendingAdjustment || 0) + pendingAdjustmentDelta
    : current.pendingAdjustment;

  accounts[index] = { ...current, ...directUpdates, pendingAdjustment: nextPendingAdjustment };
  await writeData('accounts.json', accounts);

  return Response.json(accounts[index]);
}