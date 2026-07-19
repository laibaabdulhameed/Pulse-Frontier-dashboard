import { readData, writeData } from '../../../../lib/server/jsonStore';

export async function PATCH(request, { params }) {
  const { id } = await params;
  const updates = await request.json();

  const accounts = await readData('accounts.json');
  const index = accounts.findIndex(a => a.id === id);

  if (index === -1) {
    return Response.json({ error: `Account "${id}" not found.` }, { status: 404 });
  }

  accounts[index] = { ...accounts[index], ...updates };
  await writeData('accounts.json', accounts);

  return Response.json(accounts[index]);
}