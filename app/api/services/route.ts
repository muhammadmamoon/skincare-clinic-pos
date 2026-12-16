import { NextResponse } from 'next/server';
import { query } from '../../lib/db';

// The services table has no `status` column (see databaseSQLQuery), so every service is listed.
export async function GET() {
  const services = await query('SELECT * FROM services ORDER BY name ASC');
  return NextResponse.json(services);
}

export async function POST(req: Request) {
  const { name, price } = await req.json();
  await query('INSERT INTO services (name, price) VALUES (?, ?)', [name, price]);
  return NextResponse.json({ success: true });
}

export async function PUT(req: Request) {
  const { id, name, price } = await req.json();
  await query('UPDATE services SET name = ?, price = ? WHERE id = ?', [name, price, id]);
  return NextResponse.json({ success: true });
}
