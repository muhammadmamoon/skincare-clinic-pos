import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';
import { DEMO_MODE, demoBlocked } from '../../../lib/demo';

// Users ki list dekhna
export async function GET() {
  const users = await query('SELECT id, username, role, created_at FROM users ORDER BY id DESC');
  return NextResponse.json(users);
}

// Naya User create karna
export async function POST(req: Request) {
  if (DEMO_MODE) return demoBlocked();
  const { username, password, role } = await req.json();
  try {
    await query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, password, role]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: 'Username already exists!' }, { status: 400 });
  }
}

// Admin Password Update & User Delete
export async function PUT(req: Request) {
  const { userId, newPassword } = await req.json();
  await query('UPDATE users SET password = ? WHERE id = ?', [newPassword, userId]);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  if (DEMO_MODE) return demoBlocked();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  
  // Rule: Admin khud ko delete na kar sakay accidentally
  await query('DELETE FROM users WHERE id = ? AND username != "admin"', [id]);
  return NextResponse.json({ success: true });
}