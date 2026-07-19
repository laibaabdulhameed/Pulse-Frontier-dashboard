import { readData, writeData } from '../../../../lib/server/jsonStore';

export async function PATCH(request, { params }) {
  const { id } = await params;
  const saleId = Number(id);
  const updates = await request.json();

  const sales = await readData('sales.json');
  const index = sales.findIndex(s => s.id === saleId);

  if (index === -1) {
    return Response.json({ error: `Sale "${id}" not found.` }, { status: 404 });
  }

  sales[index] = { ...sales[index], ...updates };
  await writeData('sales.json', sales);

  return Response.json(sales[index]);
}