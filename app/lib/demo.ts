import { NextResponse } from 'next/server';

// DEMO_MODE=true set ho to user create/delete/revoke block hote hain,
// taake public demo mein koi account ka access na chheen sake.
export const DEMO_MODE = process.env.DEMO_MODE === 'true';

export function demoBlocked() {
  return NextResponse.json(
    { success: false, error: 'Demo mode mein user create/delete/revoke allowed nahi hai.' },
    { status: 403 }
  );
}
