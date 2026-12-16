import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export async function GET() {
  try {
    const staff = await query('SELECT * FROM staff ORDER BY id DESC');
    return NextResponse.json(staff);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const designation = String(body.designation || '').trim();
    const phone = String(body.phone || '').trim();
    const baseSalary = Number(body.base_salary);

    // Schema mein name, designation aur phone NOT NULL hain
    if (!name) return NextResponse.json({ success: false, error: 'Staff ka naam zaroori hai.' }, { status: 400 });
    if (!designation) return NextResponse.json({ success: false, error: 'Designation zaroori hai.' }, { status: 400 });
    if (!phone) return NextResponse.json({ success: false, error: 'Phone number zaroori hai.' }, { status: 400 });
    if (isNaN(baseSalary) || baseSalary < 0) {
      return NextResponse.json({ success: false, error: 'Base salary sahi number honi chahiye.' }, { status: 400 });
    }

    await query(
      'INSERT INTO staff (name, designation, phone, base_salary) VALUES (?, ?, ?, ?)',
      [name, designation, phone, baseSalary.toFixed(2)]
    );
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: 'Staff save nahi hua.', details: err.message }, { status: 500 });
  }
}
