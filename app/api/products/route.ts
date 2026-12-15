import { NextResponse } from 'next/server';
import { query } from '../../lib/db';

export async function GET() {
  const products = await query('SELECT * FROM products ORDER BY id DESC');
  return NextResponse.json(products);
}

export async function POST(req: Request) {
  const { name, buying_price, selling_price, stock, description } = await req.json();
  await query(
    'INSERT INTO products (name, buying_price, selling_price, stock, description) VALUES (?, ?, ?, ?, ?)', 
    [name, buying_price, selling_price, stock, description]
  );
  return NextResponse.json({ success: true });
}

export async function PUT(req: Request) {
  const { id, name, buying_price, selling_price, stock, description } = await req.json();
  await query(
    'UPDATE products SET name = ?, buying_price = ?, selling_price = ?, stock = ?, description = ? WHERE id = ?', 
    [name, buying_price, selling_price, stock, description, id]
  );
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  await query('DELETE FROM products WHERE id = ?', [id]);
  return NextResponse.json({ success: true });
}