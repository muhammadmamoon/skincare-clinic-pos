import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export async function GET() {
  try {
    const expenses = await query('SELECT * FROM expenses ORDER BY date DESC, id DESC');
    const salaries = await query(
      `SELECT sal.*, s.name FROM salaries sal
       JOIN staff s ON sal.staff_id = s.id ORDER BY sal.date_paid DESC`
    );
    return NextResponse.json({ expenses, salaries });
  } catch (err: any) {
    return NextResponse.json({ expenses: [], salaries: [], error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const amount = Number(body.amount);

    if (isNaN(amount) || amount <= 0) {
      return NextResponse.json({ success: false, error: 'Amount 0 se zyada honi chahiye.' }, { status: 400 });
    }

    if (body.type === 'expense') {
      const title = String(body.title || '').trim();
      const category = String(body.category || '').trim();
      if (!title) return NextResponse.json({ success: false, error: 'Expense ka title zaroori hai.' }, { status: 400 });
      if (!category) return NextResponse.json({ success: false, error: 'Category zaroori hai.' }, { status: 400 });

      await query(
        'INSERT INTO expenses (title, category, amount, date) VALUES (?, ?, ?, CURDATE())',
        [title, category, amount.toFixed(2)]
      );
    } else if (body.type === 'salary') {
      const staffId = parseInt(body.staff_id);
      const salaryMonth = String(body.salary_month || '').trim();
      if (isNaN(staffId)) return NextResponse.json({ success: false, error: 'Staff select karein.' }, { status: 400 });
      if (!salaryMonth) return NextResponse.json({ success: false, error: 'Salary month zaroori hai.' }, { status: 400 });

      // Same staff ki same month ki salary do dafa na jaye
      const existing: any = await query(
        'SELECT id FROM salaries WHERE staff_id = ? AND salary_month = ? LIMIT 1',
        [staffId, salaryMonth]
      );
      if (existing.length) {
        return NextResponse.json({ success: false, error: `Is staff ki ${salaryMonth} ki salary pehle se di ja chuki hai.` }, { status: 409 });
      }

      await query(
        'INSERT INTO salaries (staff_id, amount_paid, salary_month) VALUES (?, ?, ?)',
        [staffId, amount.toFixed(2), salaryMonth]
      );
    } else {
      return NextResponse.json({ success: false, error: 'Invalid entry type.' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: 'Entry save nahi hui.', details: err.message }, { status: 500 });
  }
}
