import { readData, writeData } from '../../../lib/server/jsonStore';

export async function GET() {
  const accounts = await readData('accounts.json');
  return Response.json(accounts);
}

export async function POST(request) {
  const newAccount = await request.json();

  if (!newAccount.name || !newAccount.email || !newAccount.code || newAccount.personal_rate == null) {
    return Response.json({ error: 'Name, email, code, and personal_rate are required.' }, { status: 400 });
  }
  if (newAccount.type === 'influencer' && !newAccount.recruited_by) {
    return Response.json({ error: 'An influencer requires recruited_by.' }, { status: 400 });
  }
  if (newAccount.type === 'salesperson' && newAccount.recruited_by) {
    return Response.json({ error: 'recruited_by must be null for a salesperson.' }, { status: 400 });
  }

  const accounts = await readData('accounts.json');

  if (accounts.some(a => a.code === newAccount.code)) {
    return Response.json({ error: `Referral code "${newAccount.code}" is already in use.` }, { status: 409 });
  }

  const accountToSave = { ...newAccount, pendingAdjustment: 0 };
  accounts.push(accountToSave);
  await writeData('accounts.json', accounts);

  return Response.json(accountToSave, { status: 201 });
}