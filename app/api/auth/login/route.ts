import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export async function POST(req: Request) {
  try {
    const { username, password, role } = await req.json();

    const user: any = await query(
      'SELECT * FROM users WHERE username = ? AND password = ? AND role = ?',
      [username, password, role]
    );

    if (user.length > 0) {
      return NextResponse.json({
        success: true,
        user: { id: user[0].id, username: user[0].username, role: user[0].role },
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid credentials or role mismatch!' }, { status: 401 });
  } catch (err: any) {
    console.error('Login error:', err);
    return NextResponse.json(
      { success: false, error: `Database error: ${err?.code || err?.message || 'unknown'}` },
      { status: 500 }
    );
  }
}
