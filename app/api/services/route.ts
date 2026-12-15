import { NextResponse } from 'next/server';
import { query } from '../../lib/db';

export async function GET() {
  const services = await query('SELECT * FROM services WHERE status = "Active" ORDER BY name ASC');
  return NextResponse.json(services);
}

export async function POST(req: Request) {
  const { name, price } = await req.json();
  await query('INSERT INTO services (name, price) VALUES (?, ?)', [name, price]);
  return NextResponse.json({ success: true });
}

export async function PUT(req: Request) {
  const { id, name, price, status } = await req.json();
  await query('UPDATE services SET name = ?, price = ?, status = ? WHERE id = ?', [name, price, status, id]);
  return NextResponse.json({ success: true });
}