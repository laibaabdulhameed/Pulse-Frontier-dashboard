import { readData, writeData } from '../../../lib/server/jsonStore';

export async function GET() {
  const sales = await readData('sales.json');
  return Response.json(sales);
}

export async function POST(request) {
  const newSale = await request.json();

  if (!newSale.sale_date || !newSale.order_number || !newSale.customer_name || !newSale.product || newSale.amount == null || !newSale.account_id) {
    return Response.json({ error: 'sale_date, order_number, customer_name, product, amount, and account_id are required.' }, { status: 400 });
  }

  const sales = await readData('sales.json');

  if (sales.some(s => s.order_number === newSale.order_number)) {
    return Response.json({ error: `Order number "${newSale.order_number}" already exists.` }, { status: 409 });
  }

  const id = 'sale-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const saleToSave = {
    id,
    sale_date: newSale.sale_date,
    order_number: newSale.order_number,
    customer_name: newSale.customer_name,
    product: newSale.product,
    amount: newSale.amount,
    account_id: newSale.account_id,
    status: newSale.status || 'approved',
    personal_rate_snap: newSale.personal_rate_snap,
    override_rate_snap: newSale.override_rate_snap || 0,
    personal_batch_id: null,
    override_batch_id: null,
  };

  sales.push(saleToSave);
  await writeData('sales.json', sales);

  return Response.json(saleToSave, { status: 201 });
}