import { readData, writeData } from '../../../lib/server/jsonStore';

export async function GET() {
  const sales = await readData('sales.json');
  return Response.json(sales);
}

export async function POST(request) {
  const newSale = await request.json();

  if (!newSale.date || !newSale.order || !newSale.customer?.trim() || !newSale.product?.trim() || !newSale.code) {
    return Response.json({ error: 'Date, order, customer, product, and code are required.' }, { status: 400 });
  }
  if (typeof newSale.amount !== 'number' || isNaN(newSale.amount) || newSale.amount <= 0) {
    return Response.json({ error: 'Commissionable Sale must be a positive number.' }, { status: 400 });
  }

  const sales = await readData('sales.json');

  // server owns the id, same reasoning as it will for payouts:
  // client-side counters (nextSaleId) don't survive a refresh reliably
  const nextId = sales.reduce((max, s) => Math.max(max, s.id), 0) + 1;

  const sale = {
    id: nextId,
    date: newSale.date,
    order: newSale.order,
    customer: newSale.customer.trim(),
    product: newSale.product.trim(),
    amount: newSale.amount,
    code: newSale.code,
    status: newSale.status || 'Approved',
    personalRate: newSale.personalRate ?? 0,
    overrideRate: newSale.overrideRate ?? 0,
    personalBatchId: null,
    overrideBatchId: null,
  };

  sales.push(sale);
  await writeData('sales.json', sales);

  return Response.json(sale, { status: 201 });
}