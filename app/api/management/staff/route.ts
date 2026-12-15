import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export async function GET() {
  const staff = await query('SELECT * FROM staff ORDER BY id DESC');
  return NextResponse.json(staff);
}

export async function POST(req: Request) {
  const { name, designation, base_salary } = await req.json();
  await query('INSERT INTO staff (name, designation, base_salary) VALUES (?, ?, ?)', [name, designation, base_salary]);
  return NextResponse.json({ success: true });
}