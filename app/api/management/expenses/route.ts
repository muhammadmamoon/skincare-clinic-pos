import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export async function GET() {
  const expenses = await query('SELECT * FROM expenses ORDER BY date DESC');
  const salaries = await query(
    `SELECT sal.*, s.name FROM salaries sal 
     JOIN staff s ON sal.staff_id = s.id ORDER BY sal.payment_date DESC`
  );
  return NextResponse.json({ expenses, salaries });
}

export async function POST(req: Request) {
  const { type, title, category, amount, staff_id, salary_month } = await req.json();
  
  if (type === 'expense') {
    await query('INSERT INTO expenses (title, category, amount, date) VALUES (?, ?, ?, CURDATE())', [title, category, amount]);
  } else if (type === 'salary') {
    await query('INSERT INTO salaries (staff_id, amount_paid, salary_month) VALUES (?, ?, ?)', [staff_id, amount, salary_month]);
  }
  return NextResponse.json({ success: true });
}