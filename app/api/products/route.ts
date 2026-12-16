import { NextResponse } from 'next/server';
import { query } from '../../lib/db';

// The products table has no `description` column (see databaseSQLQuery), so it is not stored.
export async function GET() {
  const products = await query('SELECT * FROM products ORDER BY id DESC');
  return NextResponse.json(products);
}

export async function POST(req: Request) {
  const { name, buying_price, selling_price, stock } = await req.json();
  if (!String(name || '').trim()) {
    return NextResponse.json({ success: false, error: 'Product name required hai.' }, { status: 400 });
  }
  await query(
    'INSERT INTO products (name, buying_price, selling_price, stock) VALUES (?, ?, ?, ?)',
    [String(name).trim(), Number(buying_price) || 0, Number(selling_price) || 0, Number(stock) || 0]
  );
  return NextResponse.json({ success: true });
}

export async function PUT(req: Request) {
  const { id, name, buying_price, selling_price, stock } = await req.json();
  if (!String(name || '').trim()) {
    return NextResponse.json({ success: false, error: 'Product name required hai.' }, { status: 400 });
  }
  await query(
    'UPDATE products SET name = ?, buying_price = ?, selling_price = ?, stock = ? WHERE id = ?',
    [String(name).trim(), Number(buying_price) || 0, Number(selling_price) || 0, Number(stock) || 0, id]
  );
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  await query('DELETE FROM products WHERE id = ?', [id]);
  return NextResponse.json({ success: true });
}
