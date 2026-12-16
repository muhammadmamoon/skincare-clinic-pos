import { NextResponse } from 'next/server';
import { query } from '../../lib/db';

export async function POST(req: Request) {
  try {
    const { queue_id, products, services, payment_method, discount } = await req.json();

    let total_products_amount = 0;
    let total_services_amount = 0;

    // 1. Safe calculation loops using fallback properties
    products.forEach((p: any) => { 
      const pPrice = (Number(p.selling_price) || Number(p.price) || 0);
      total_products_amount += pPrice * (p.quantity || 1); 
    });

    services.forEach((s: any) => { 
      const sPrice = (Number(s.selling_price) || Number(s.price) || 0);
      total_services_amount += sPrice; 
    });
    
    const subtotal = total_products_amount + total_services_amount;
    const flatDiscount = Number(discount) || 0;
    const total_bill = Math.max(0, subtotal - flatDiscount);

    // Operational Guard Checks
    if (subtotal <= 0) {
      return NextResponse.json({ success: false, error: 'Invoice zero amount par create nahi ho sakti!' }, { status: 400 });
    }

    // 2. Master Invoice Record Entry
    const saleResult: any = await query(
      'INSERT INTO sales (queue_id, total_products_amount, total_services_amount, total_bill, payment_method) VALUES (?, ?, ?, ?, ?)',
      [queue_id, total_products_amount, total_services_amount, total_bill, payment_method]
    );
    const saleId = saleResult.insertId;

    // 3. Save Product Items & Update Stock count
    for (const prod of products) {
      const prodPrice = (Number(prod.selling_price) || Number(prod.price) || 0);
      await query(
        'INSERT INTO sales_items (sale_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)', 
        [saleId, prod.id, prod.quantity, prodPrice]
      );
      await query('UPDATE products SET stock = stock - ? WHERE id = ?', [prod.quantity, prod.id]);
    }

    // 4. Save Rendered Services
    for (const serv of services) {
      const servPrice = (Number(serv.selling_price) || Number(serv.price) || 0);
      await query(
        'INSERT INTO sales_services (sale_id, service_id, price_charged) VALUES (?, ?, ?)', 
        [saleId, serv.id, servPrice]
      );
    }

    // 5. Update Patient Queue status flow
    await query('UPDATE queue SET status = "Completed" WHERE id = ?', [queue_id]);
    
    return NextResponse.json({ success: true, saleId });

  } catch (error: any) {
    console.error("Database Transaction Error: ", error);
    return NextResponse.json({ success: false, error: 'Transaction processing aborted', details: error.message }, { status: 500 });
  }
}