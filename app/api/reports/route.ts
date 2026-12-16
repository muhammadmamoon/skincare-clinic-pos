import { NextResponse } from 'next/server';
import { query } from '../../lib/db';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') || 'sales';
  const startDate = searchParams.get('startDate') || '2026-01-01';
  const endDate = searchParams.get('endDate') || '2026-12-31';
  const threshold = parseInt(searchParams.get('threshold') || '5');

  try {
    // 1. Sales Ledger Report
    if (type === 'sales') {
      const data = await query(
        `SELECT s.*, q.customer_name, q.customer_phone
         FROM sales s LEFT JOIN queue q ON s.queue_id = q.id
         WHERE DATE(s.created_at) BETWEEN ? AND ? ORDER BY s.created_at DESC`,
        [startDate, endDate]
      );
      return NextResponse.json(data);
    }

    // 2. Low Stock Alerts
    if (type === 'stock') {
      const data = await query(
        `SELECT *, (selling_price - buying_price) as unit_profit,
        ((selling_price - buying_price) * stock) as total_expected_margin
         FROM products WHERE stock <= ? ORDER BY stock ASC`,
        [threshold]
      );
      return NextResponse.json(data);
    }

    // 3. Item Activity Velocity
    if (type === 'activity') {
      const data = await query(
        `SELECT p.name, SUM(si.quantity) as total_units_sold,
         SUM(si.quantity * si.price_at_sale) as total_revenue_generated
         FROM sales_items si JOIN products p ON si.product_id = p.id
         JOIN sales s ON si.sale_id = s.id WHERE DATE(s.created_at) BETWEEN ? AND ?
         GROUP BY p.id, p.name ORDER BY total_units_sold DESC`,
        [startDate, endDate]
      );
      return NextResponse.json(data);
    }

    // 4. Customer Directory
    if (type === 'customers') {
      const data = await query(
        `SELECT customer_name, customer_phone, COUNT(id) as total_visits, MAX(created_at) as last_visit_date
         FROM queue GROUP BY customer_name, customer_phone ORDER BY total_visits DESC`
      );
      return NextResponse.json(data);
    }

    // 5. Expenses
    if (type === 'expenses') {
      const data = await query(`SELECT * FROM expenses WHERE date BETWEEN ? AND ? ORDER BY date DESC`, [startDate, endDate]);
      return NextResponse.json(data);
    }

    // 6. Salaries
    if (type === 'salaries') {
      const data = await query(
        `SELECT sal.*, s.name as staff_name, s.designation FROM salaries sal
         JOIN staff s ON sal.staff_id = s.id WHERE DATE(sal.date_paid) BETWEEN ? AND ? ORDER BY sal.date_paid DESC`,
        [startDate, endDate]
      );
      return NextResponse.json(data);
    }

    // 🔥 7. CONSOLIDATED PROFIT & LOSS MATRIX
    // Schema mein sales par product/service totals store nahi hote, isliye
    // sales_items aur sales_services ke price_at_sale se nikalte hain.
    if (type === 'summary') {
      const [productSell]: any = await query(
        `SELECT IFNULL(SUM(si.quantity * si.price_at_sale), 0) as total
         FROM sales_items si JOIN sales s ON si.sale_id = s.id
         WHERE DATE(s.created_at) BETWEEN ? AND ?`,
        [startDate, endDate]
      );
      const [serviceSell]: any = await query(
        `SELECT IFNULL(SUM(ss.quantity * ss.price_at_sale), 0) as total
         FROM sales_services ss JOIN sales s ON ss.sale_id = s.id
         WHERE DATE(s.created_at) BETWEEN ? AND ?`,
        [startDate, endDate]
      );
      const [purchaseCost]: any = await query(
        `SELECT IFNULL(SUM(si.quantity * p.buying_price), 0) as total
         FROM sales_items si JOIN products p ON si.product_id = p.id
         JOIN sales s ON si.sale_id = s.id
         WHERE DATE(s.created_at) BETWEEN ? AND ?`,
        [startDate, endDate]
      );
      const [discountData]: any = await query(
        `SELECT IFNULL(SUM(discount), 0) as total FROM sales WHERE DATE(created_at) BETWEEN ? AND ?`,
        [startDate, endDate]
      );
      const [expenseData]: any = await query(
        `SELECT IFNULL(SUM(amount), 0) as total FROM expenses WHERE date BETWEEN ? AND ?`,
        [startDate, endDate]
      );
      const [salaryData]: any = await query(
        `SELECT IFNULL(SUM(amount_paid), 0) as total FROM salaries WHERE DATE(date_paid) BETWEEN ? AND ?`,
        [startDate, endDate]
      );

      const purchase = Number(purchaseCost.total);
      const product_sell = Number(productSell.total);
      const service_sell = Number(serviceSell.total);
      const discount = Number(discountData.total);
      const expenses = Number(expenseData.total);
      const salaries = Number(salaryData.total);

      // Net revenue (discount ke baad) minus all cost outlays
      const net_profit = (product_sell + service_sell - discount) - (purchase + expenses + salaries);

      return NextResponse.json([{
        purchase,
        product_sell,
        service_sell,
        discount,
        expenses,
        salaries,
        net_profit
      }]);
    }

    return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: 'Database tracking failed', details: err.message }, { status: 500 });
  }
}
