import { NextResponse } from 'next/server';
import { getConnection } from '../../lib/db';

// =========================================================================
// POST /api/billing : invoice save karna
// Poora kaam ek transaction mein hota hai: agar koi step fail ho to kuch bhi
// save nahi hota (na adhoora invoice, na galat stock).
// Prices aur stock server DB se khud check karta hai, client ke bheje hue
// numbers par bharosa nahi kiya jata.
// =========================================================================
export async function POST(req: Request) {
  let conn: any = null;
  try {
    const body = await req.json();
    const queueId = parseInt(body.queue_id);
    const productList: any[] = Array.isArray(body.products) ? body.products : [];
    const serviceList: any[] = Array.isArray(body.services) ? body.services : [];
    const paymentMethod = String(body.payment_method || 'Cash Drawer Account');
    const requestedDiscount = Math.max(0, Number(body.discount) || 0);

    if (isNaN(queueId)) {
      return NextResponse.json({ success: false, error: 'Pehle customer ka token select karein.' }, { status: 400 });
    }

    conn = await getConnection();
    await conn.beginTransaction();

    // 1. Customer info queue se
    const [queueRows]: any = await conn.execute(
      'SELECT customer_name, customer_phone, status FROM queue WHERE id = ? FOR UPDATE',
      [queueId]
    );
    if (!queueRows.length) throw new Error('Token nahi mila.');
    if (queueRows[0].status === 'Completed') throw new Error('Is token ka invoice pehle se bana hua hai.');

    // 2. Products: stock lock karke check karna
    const productLines: { id: number; name: string; quantity: number; price: number }[] = [];
    for (const p of productList) {
      const pid = parseInt(p.id);
      const qty = Math.max(1, parseInt(p.quantity) || 1);
      if (isNaN(pid)) continue;
      const [rows]: any = await conn.execute(
        'SELECT name, stock, selling_price FROM products WHERE id = ? FOR UPDATE',
        [pid]
      );
      if (!rows.length) throw new Error('Product database mein nahi mila.');
      if (rows[0].stock < qty) {
        throw new Error(`${rows[0].name} ka stock kam hai (available: ${rows[0].stock}).`);
      }
      productLines.push({ id: pid, name: rows[0].name, quantity: qty, price: Number(rows[0].selling_price) || 0 });
    }

    // 3. Services: DB se price
    const serviceLines: { id: number; name: string; price: number }[] = [];
    for (const s of serviceList) {
      const sid = parseInt(s.id);
      if (isNaN(sid)) continue;
      const [rows]: any = await conn.execute(
        'SELECT name, price, selling_price FROM services WHERE id = ?',
        [sid]
      );
      if (!rows.length) throw new Error('Service database mein nahi mili.');
      const price = Number(rows[0].selling_price) || Number(rows[0].price) || 0;
      serviceLines.push({ id: sid, name: rows[0].name, price });
    }

    const productsTotal = productLines.reduce((acc, p) => acc + p.price * p.quantity, 0);
    const servicesTotal = serviceLines.reduce((acc, s) => acc + s.price, 0);
    const subtotal = productsTotal + servicesTotal;

    if (subtotal <= 0) {
      throw new Error('Invoice zero amount par create nahi ho sakti!');
    }
    const discount = Math.min(requestedDiscount, subtotal);
    const totalBill = subtotal - discount;

    // 4. Sales header
    const [saleResult]: any = await conn.execute(
      'INSERT INTO sales (queue_id, customer_name, customer_phone, total_bill, discount, payment_method) VALUES (?, ?, ?, ?, ?, ?)',
      [
        queueId,
        queueRows[0].customer_name,
        queueRows[0].customer_phone,
        totalBill.toFixed(2),
        discount.toFixed(2),
        paymentMethod,
      ]
    );
    const saleId = saleResult.insertId;

    // 5. Product lines + stock minus
    for (const p of productLines) {
      await conn.execute(
        'INSERT INTO sales_items (sale_id, product_id, quantity, price_at_sale) VALUES (?, ?, ?, ?)',
        [saleId, p.id, p.quantity, p.price.toFixed(2)]
      );
      await conn.execute('UPDATE products SET stock = stock - ? WHERE id = ?', [p.quantity, p.id]);
    }

    // 6. Service lines
    for (const s of serviceLines) {
      await conn.execute(
        'INSERT INTO sales_services (sale_id, service_id, quantity, price_at_sale) VALUES (?, ?, 1, ?)',
        [saleId, s.id, s.price.toFixed(2)]
      );
    }

    // 7. Token complete
    await conn.execute('UPDATE queue SET status = "Completed" WHERE id = ?', [queueId]);

    await conn.commit();
    return NextResponse.json({ success: true, saleId, total_bill: totalBill });
  } catch (error: any) {
    if (conn) {
      try { await conn.rollback(); } catch {}
    }
    console.error('Billing transaction error: ', error);
    const userFacing = typeof error?.message === 'string' && !error?.code;
    return NextResponse.json(
      { success: false, error: userFacing ? error.message : 'Transaction processing aborted', details: error?.message },
      { status: userFacing ? 400 : 500 }
    );
  } finally {
    if (conn) conn.release();
  }
}
