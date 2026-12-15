import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export async function GET() {
  // Aaj ki date ki attendance fetch karna
  const list = await query(
    `SELECT a.*, s.name, s.designation FROM attendance a 
     JOIN staff s ON a.staff_id = s.id WHERE a.date = CURDATE()`
  );
  return NextResponse.json(list);
}

export async function POST(req: Request) {
  const { records } = await req.json(); // Array of {staff_id, status}
  try {
    for (const rec of records) {
      await query(
        `INSERT INTO attendance (staff_id, status, date) VALUES (?, ?, CURDATE()) 
         ON DUPLICATE KEY UPDATE status = VALUES(status)`,
        [rec.staff_id, rec.status]
      );
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}