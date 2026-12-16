// =========================================================================
// Demo seed: services, products, staff, 14 din ki history (tokens + invoices),
// expenses, salaries aur aaj ki attendance.
//
// Idempotent hai: dobara chalane par jo cheez pehle se hai woh dobara nahi banti,
// aur history sirf tab banti hai jab demo customers (phone 03990000xxx) na hon.
//
// Usage (DB env variables set kar ke):
//   DB_HOST=127.0.0.1 DB_USER=... DB_PASSWORD=... DB_NAME=... npm run seed:demo
// Password ko kisi file mein commit na karein; env variable mein rakhein.
// =========================================================================
import mysql from 'mysql2/promise';

const DEMO_PHONE_PREFIX = '03990000';

const NEW_SERVICES = [
  ['Anti-Aging Facial', 95],
  ['Dermaplaning', 60],
  ['Glow Peel', 85],
  ['Under-Eye Treatment', 45],
  ['Hair Growth Therapy', 120],
  ['Vitamin Injection Therapy', 80],
];

const NEW_PRODUCTS = [
  // [name, buying, selling, stock]
  ['Sunscreen SPF 50', 10, 22, 25],
  ['Niacinamide Serum', 8, 18, 20],
  ['Hyaluronic Moisturizer', 9, 20, 15],
  ['Gentle Cleanser', 4, 11, 30],
  ['Retinol Cream', 14, 32, 12],
  ['Under-Eye Gel', 6, 15, 18],
  ['Lip Balm SPF 15', 2, 6, 40],
  ['Face Mask Sheet', 1.5, 4, 60],
];

const NEW_STAFF = [
  // [name, designation, phone, base_salary]
  ['Ayesha Noor', 'Receptionist', '03002220001', 900],
  ['Hina Khan', 'Therapist', '03002220002', 1100],
  ['Ali Raza', 'Assistant', '03002220003', 600],
  ['Sana Malik', 'Beautician', '03002220004', 1000],
];

const CUSTOMER_NAMES = [
  'Sara Ahmed', 'Hira Tariq', 'Fatima Zahra', 'Mehwish Iqbal', 'Ayesha Siddiqui',
  'Noor Fatima', 'Komal Shah', 'Rabia Hassan', 'Zainab Javed', 'Maria Qureshi',
  'Iqra Nadeem', 'Sadia Rehman', 'Amna Latif', 'Kiran Abbas', 'Saima Anwar',
  'Laiba Ghani', 'Areeba Khalid', 'Momina Bilal', 'Sobia Naveed', 'Tooba Arif',
  'Mahnoor Yousaf', 'Dua Imran', 'Rimsha Kamran', 'Anum Shakeel', 'Bushra Waseem',
  'Fiza Rauf', 'Nimra Saleem', 'Hafsa Tanveer',
];

const PAYMENT_METHODS = ['Cash', 'Card', 'Mobile Wallet'];

const ATTENDANCE_CYCLE = ['Present', 'Present', 'Present', 'Late', 'Leave'];

function pad(n, width) {
  return String(n).padStart(width, '0');
}

function daysAgo(days, hour, minute) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function monthLabel(offsetMonths) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - offsetMonths);
  return d.toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

async function main() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
    multipleStatements: false,
  });

  const summary = {};

  try {
    // 1. Services (naam ke case-insensitive check ke saath)
    let added = 0;
    for (const [name, price] of NEW_SERVICES) {
      const [rows] = await db.execute('SELECT id FROM services WHERE LOWER(name) = LOWER(?)', [name]);
      if (rows.length === 0) {
        await db.execute('INSERT INTO services (name, price, selling_price) VALUES (?, ?, ?)', [name, price, price]);
        added++;
      }
    }
    summary.services_added = added;

    // Purani services jin ka selling_price 0 hai, unhe price ke barabar kar do
    const [fixed] = await db.execute('UPDATE services SET selling_price = price WHERE selling_price = 0 AND price > 0');
    summary.services_price_fixed = fixed.affectedRows;

    // 2. Products
    added = 0;
    for (const [name, buying, selling, stock] of NEW_PRODUCTS) {
      const [rows] = await db.execute('SELECT id FROM products WHERE LOWER(name) = LOWER(?)', [name]);
      if (rows.length === 0) {
        await db.execute(
          'INSERT INTO products (name, stock, buying_price, selling_price) VALUES (?, ?, ?, ?)',
          [name, stock, buying, selling]
        );
        added++;
      }
    }
    summary.products_added = added;

    // 3. Staff (phone se identify hota hai)
    added = 0;
    for (const [name, designation, phone, salary] of NEW_STAFF) {
      const [rows] = await db.execute('SELECT id FROM staff WHERE phone = ?', [phone]);
      if (rows.length === 0) {
        await db.execute(
          'INSERT INTO staff (name, designation, phone, base_salary) VALUES (?, ?, ?, ?)',
          [name, designation, phone, salary]
        );
        added++;
      }
    }
    summary.staff_added = added;

    const [services] = await db.execute('SELECT id, name, selling_price FROM services WHERE selling_price > 0 ORDER BY id');
    const [products] = await db.execute('SELECT id, name, selling_price, stock FROM products WHERE selling_price > 0 ORDER BY id');
    const [staff] = await db.execute('SELECT id FROM staff ORDER BY id');

    // 4. 14 din ki history (28 customers, har din 2 tokens + invoices)
    const [existingDemo] = await db.execute(
      'SELECT COUNT(*) AS c FROM queue WHERE customer_phone LIKE ?',
      [`${DEMO_PHONE_PREFIX}%`]
    );
    if (Number(existingDemo[0].c) === 0 && services.length && products.length) {
      const tokenPerDay = {};
      let invoices = 0;
      for (let i = 0; i < 28; i++) {
        const dayOffset = 1 + Math.floor(i / 2);
        tokenPerDay[dayOffset] = (tokenPerDay[dayOffset] || 0) + 1;
        const tokenNumber = tokenPerDay[dayOffset];
        const createdAt = daysAgo(dayOffset, 10 + (i % 2) * 4, (i * 7) % 60);
        const name = CUSTOMER_NAMES[i];
        const phone = `${DEMO_PHONE_PREFIX}${pad(i + 1, 3)}`;

        // Token
        const [q] = await db.execute(
          'INSERT INTO queue (customer_name, customer_phone, token_number, status, created_at) VALUES (?, ?, ?, "Completed", ?)',
          [name, phone, tokenNumber, createdAt]
        );
        const queueId = q.insertId;

        // Service(s): 1 ya 2
        const svcCount = i % 3 === 0 ? 2 : 1;
        const chosenServices = [];
        for (let s = 0; s < svcCount; s++) {
          chosenServices.push(services[(i * 3 + s * 5) % services.length]);
        }
        const uniqueServices = [...new Map(chosenServices.map((s) => [s.id, s])).values()];
        for (const svc of uniqueServices) {
          await db.execute('INSERT INTO queue_services (queue_id, service_id) VALUES (?, ?)', [queueId, svc.id]);
        }

        // Product: har teesre customer ko ek product
        const product = i % 3 === 1 ? products[(i * 2) % products.length] : null;
        const servicesTotal = uniqueServices.reduce((acc, s) => acc + Number(s.selling_price), 0);
        const productsTotal = product ? Number(product.selling_price) : 0;
        const subtotal = servicesTotal + productsTotal;
        const discount = i % 5 === 0 ? 5 : 0;
        const totalBill = subtotal - discount;
        const payment = PAYMENT_METHODS[i % PAYMENT_METHODS.length];

        const [sale] = await db.execute(
          'INSERT INTO sales (queue_id, customer_name, customer_phone, total_bill, discount, payment_method, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [queueId, name, phone, totalBill.toFixed(2), discount.toFixed(2), payment, createdAt]
        );
        const saleId = sale.insertId;

        for (const svc of uniqueServices) {
          await db.execute(
            'INSERT INTO sales_services (sale_id, service_id, quantity, price_at_sale) VALUES (?, ?, 1, ?)',
            [saleId, svc.id, Number(svc.selling_price).toFixed(2)]
          );
        }
        if (product) {
          await db.execute(
            'INSERT INTO sales_items (sale_id, product_id, quantity, price_at_sale) VALUES (?, ?, 1, ?)',
            [saleId, product.id, Number(product.selling_price).toFixed(2)]
          );
          await db.execute('UPDATE products SET stock = GREATEST(stock - 1, 0) WHERE id = ?', [product.id]);
        }
        invoices++;
      }
      summary.customers_and_invoices_created = invoices;
    } else {
      summary.history = 'skipped (demo history pehle se maujood hai ya services/products nahi hain)';
    }

    // 5. Expenses (14 din mein 5 entries; title + date se duplicate check)
    const expenseRows = [
      ['Electric Bill Clinic', 'Utilities', 180, 3],
      ['Cleaning Supplies', 'Miscellaneous', 45, 6],
      ['Instagram Ads', 'Marketing', 60, 9],
      ['Monthly Rent', 'Rent', 1200, 12],
      ['Tea & Refreshments', 'Refreshment', 25, 13],
    ];
    added = 0;
    for (const [title, category, amount, days] of expenseRows) {
      const d = daysAgo(days, 9, 0);
      const dateStr = d.toISOString().slice(0, 10);
      const [rows] = await db.execute('SELECT id FROM expenses WHERE title = ? AND date = ?', [title, dateStr]);
      if (rows.length === 0) {
        await db.execute('INSERT INTO expenses (title, category, amount, date) VALUES (?, ?, ?, ?)', [title, category, amount, dateStr]);
        added++;
      }
    }
    summary.expenses_added = added;

    // 6. Salaries: pichle 2 mahine, har staff ki (staff + month se check)
    added = 0;
    for (const s of staff) {
      for (const offset of [1, 2]) {
        const month = monthLabel(offset);
        const [rows] = await db.execute('SELECT id FROM salaries WHERE staff_id = ? AND salary_month = ?', [s.id, month]);
        if (rows.length === 0) {
          const [base] = await db.execute('SELECT base_salary FROM staff WHERE id = ?', [s.id]);
          await db.execute(
            'INSERT INTO salaries (staff_id, salary_month, amount_paid, date_paid) VALUES (?, ?, ?, ?)',
            [s.id, month, base[0].base_salary, daysAgo(offset * 30, 11, 0)]
          );
          added++;
        }
      }
    }
    summary.salaries_added = added;

    // 7. Aaj ki attendance (staff_id + date unique hai, isliye INSERT IGNORE safe hai)
    let marked = 0;
    for (let i = 0; i < staff.length; i++) {
      const status = ATTENDANCE_CYCLE[i % ATTENDANCE_CYCLE.length];
      const [r] = await db.execute(
        'INSERT IGNORE INTO attendance (staff_id, date, status) VALUES (?, CURDATE(), ?)',
        [staff[i].id, status]
      );
      marked += r.affectedRows;
    }
    summary.attendance_marked_today = marked;

    console.log('Demo seed complete:');
    console.table(summary);
  } finally {
    await db.end();
  }
}

main().catch((err) => {
  console.error('Demo seed failed:', err.message);
  process.exit(1);
});
