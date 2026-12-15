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
         WHERE DATE(s.date) BETWEEN ? AND ? ORDER BY s.date DESC`,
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
         SUM(si.quantity * si.unit_price) as total_revenue_generated
         FROM sales_items si JOIN products p ON si.product_id = p.id
         JOIN sales s ON si.sale_id = s.id WHERE DATE(s.date) BETWEEN ? AND ?
         GROUP BY p.id ORDER BY total_units_sold DESC`,
        [startDate, endDate]
      );
      return NextResponse.json(data);
    }

    // 4. Customer Directory
    if (type === 'customers') {
      const data = await query(
        `SELECT customer_name, customer_phone, COUNT(id) as total_visits, MAX(created_at) as last_visit_date 
         FROM queue GROUP BY customer_phone ORDER BY total_visits DESC`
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
         JOIN staff s ON sal.staff_id = s.id WHERE DATE(sal.payment_date) BETWEEN ? AND ? ORDER BY sal.payment_date DESC`,
        [startDate, endDate]
      );
      return NextResponse.json(data);
    }

    // 🔥 7. NEW ADVANCED COHORT: CONSOLIDATED PROFIT & LOSS MATRIX
    if (type === 'summary') {
      // Calculate Product Purchase Cost (COGS) & Sales Revenue
      const salesData: any = await query(
        `SELECT 
          IFNULL(SUM(si.quantity * p.buying_price), 0) as total_purchase_cost,
          IFNULL(SUM(s.total_products_amount), 0) as total_product_sell,
          IFNULL(SUM(s.total_services_amount), 0) as total_service_sell,
          IFNULL(SUM((s.total_products_amount + s.total_services_amount) - s.total_bill), 0) as total_discount
         FROM sales s
         LEFT JOIN sales_items si ON s.id = si.sale_id
         LEFT JOIN products p ON si.product_id = p.id
         WHERE DATE(s.date) BETWEEN ? AND ?`,
        [startDate, endDate]
      );

      // Expenses during range
      const expenseData: any = await query(`SELECT IFNULL(SUM(amount), 0) as total_exp FROM expenses WHERE date BETWEEN ? AND ?`, [startDate, endDate]);
      
      // Salaries during range
      const salaryData: any = await query(`SELECT IFNULL(SUM(amount_paid), 0) as total_sal FROM salaries WHERE DATE(payment_date) BETWEEN ? AND ?`, [startDate, endDate]);

      const purchase = Number(salesData[0].total_purchase_cost);
      const product_sell = Number(salesData[0].total_product_sell);
      const service_sell = Number(salesData[0].total_service_sell);
      const discount = Number(salesData[0].total_discount);
      const expenses = Number(expenseData[0].total_exp);
      const salaries = Number(salaryData[0].total_sal);

      // Revenue Generated minus all cost outlays
      const net_profit = (product_sell + service_sell) - (purchase + expenses + salaries);

      // Return unified calculated master object array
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