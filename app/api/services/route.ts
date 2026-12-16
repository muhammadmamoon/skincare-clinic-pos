import { NextResponse } from 'next/server';
import { query } from '../../lib/db';

// The services table has no `status` column (see databaseSQLQuery), so every service is listed.
// selling_price is kept equal to price so the front desk and billing show the same amount.
export async function GET() {
  const services = await query('SELECT * FROM services ORDER BY name ASC');
  return NextResponse.json(services);
}

async function validate(name: unknown, price: unknown, excludeId?: unknown) {
  const cleanName = String(name || '').trim();
  const amount = Number(price);
  if (!cleanName) return { error: 'Service name required hai.' };
  if (!Number.isFinite(amount) || amount < 0) return { error: 'Price 0 ya us se zyada hona chahiye.' };
  const dup: any = await query(
    'SELECT id FROM services WHERE LOWER(name) = LOWER(?) AND id <> ?',
    [cleanName, excludeId ?? 0]
  );
  if (dup.length > 0) return { error: 'Is naam ki service pehle se maujood hai.' };
  return { name: cleanName, amount };
}

export async function POST(req: Request) {
  const { name, price } = await req.json();
  const v = await validate(name, price);
  if ('error' in v) return NextResponse.json({ success: false, error: v.error }, { status: 400 });
  await query('INSERT INTO services (name, price, selling_price) VALUES (?, ?, ?)', [v.name, v.amount, v.amount]);
  return NextResponse.json({ success: true });
}

export async function PUT(req: Request) {
  const { id, name, price } = await req.json();
  const v = await validate(name, price, id);
  if ('error' in v) return NextResponse.json({ success: false, error: v.error }, { status: 400 });
  await query('UPDATE services SET name = ?, price = ?, selling_price = ? WHERE id = ?', [v.name, v.amount, v.amount, id]);
  return NextResponse.json({ success: true });
}

// Service delete: agar service kisi token ya invoice mein use hui hai to delete nahi hogi
// (warna sales history ki lines cascade ho kar mit jati).
export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = parseInt(searchParams.get('id') || '');
  if (isNaN(id)) return NextResponse.json({ success: false, error: 'Service id zaroori hai.' }, { status: 400 });

  const used: any = await query(
    `SELECT (SELECT COUNT(*) FROM sales_services WHERE service_id = ?) AS sales_count,
            (SELECT COUNT(*) FROM queue_services WHERE service_id = ?) AS queue_count`,
    [id, id]
  );
  if (Number(used[0].sales_count) > 0 || Number(used[0].queue_count) > 0) {
    return NextResponse.json(
      { success: false, error: 'Is service ki history (invoice ya token) mojood hai, is liye delete nahi ho sakti.' },
      { status: 409 }
    );
  }

  await query('DELETE FROM services WHERE id = ?', [id]);
  return NextResponse.json({ success: true });
}
