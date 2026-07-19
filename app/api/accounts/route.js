import { readData, writeData } from '../../../lib/server/jsonStore';

export async function GET() {
  const accounts = await readData('accounts.json');
  return Response.json(accounts);
}

export async function POST(request) {
  const newAccount = await request.json();

  if (!newAccount.name || !newAccount.email || !newAccount.code || newAccount.rate == null) {
    return Response.json({ error: 'Name, email, code, and rate are required.' }, { status: 400 });
  }

  const accounts = await readData('accounts.json');

  if (accounts.some(a => a.code === newAccount.code)) {
    return Response.json({ error: `Referral code "${newAccount.code}" is already in use.` }, { status: 409 });
  }

  accounts.push(newAccount);
  await writeData('accounts.json', accounts);

  return Response.json(newAccount, { status: 201 });
}