import { NextResponse } from 'next/server';
import { query } from '../../lib/db';

// =========================================================================
// 1. GET ROUTE: Live queue aur unki selected services ko read karna
// =========================================================================
export async function GET() {
  try {
    const currentQueue = await query(
      `SELECT q.id, q.customer_name, q.customer_phone, q.token_number, q.status,
              IFNULL(GROUP_CONCAT(s.name SEPARATOR ', '), 'Walk-In') as pre_service_name,
              IFNULL(GROUP_CONCAT(s.id SEPARATOR ','), '') as pre_service_ids,
              IFNULL(GROUP_CONCAT(s.id SEPARATOR ','), '') as service_ids
       FROM queue q 
       LEFT JOIN queue_services qs ON q.id = qs.queue_id
       LEFT JOIN services s ON qs.service_id = s.id 
       WHERE DATE(q.created_at) = CURDATE() 
       GROUP BY q.id, q.customer_name, q.customer_phone, q.token_number, q.status
       ORDER BY q.token_number ASC`
    );
    return NextResponse.json(Array.isArray(currentQueue) ? currentQueue : []);
  } catch (err: any) {
    return NextResponse.json([]);
  }
}

// =========================================================================
// 2. POST ROUTE: Token generate karna aur multiple services DB mein lock karna
// =========================================================================
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { customer_name, customer_phone } = body;
    
    // Array verification logic taake ghalat format data saaf ho jaye
    const rawIds = body.service_ids || body.pre_service_ids || [];
    const service_ids = Array.isArray(rawIds) 
      ? rawIds.map((id: any) => parseInt(id)).filter((id: number) => !isNaN(id))
      : [];

    // Max sequential token number nikalna
    const todaysTokens: any = await query(
      'SELECT MAX(token_number) as max_token FROM queue WHERE DATE(created_at) = CURDATE()'
    );
    const nextToken = (todaysTokens[0]?.max_token || 0) + 1;

    // A. Record ko main queue table mein insert karein
    const queueResult: any = await query(
      'INSERT INTO queue (customer_name, customer_phone, token_number, status) VALUES (?, ?, ?, "Waiting")',
      [customer_name, customer_phone, nextToken]
    );
    const newQueueId = queueResult.insertId;

    // B. Loop insertion junction table mein
    if (service_ids.length > 0) {
      for (const sId of service_ids) {
        await query(
          'INSERT INTO queue_services (queue_id, service_id) VALUES (?, ?)',
          [newQueueId, sId]
        );
      }
    }

    // C. Selected services ke names nikalna print slip ke liye
    let printed_service_names = 'Walk-In / Open Counter';
    if (service_ids.length > 0) {
      const placeholders = service_ids.map(() => '?').join(',');
      const matchedNames: any = await query(
        `SELECT GROUP_CONCAT(name SEPARATOR ', ') as names FROM services WHERE id IN (${placeholders})`,
        service_ids
      );
      if (matchedNames[0]?.names) {
        printed_service_names = matchedNames[0].names;
      }
    }

    return NextResponse.json({
      id: newQueueId,
      customer_name,
      customer_phone,
      token_number: nextToken,
      status: 'Waiting',
      pre_service_name: printed_service_names
    });

  } catch (err: any) {
    console.error("CRITICAL SQL ERROR LOGS: ", err);
    // 🔥 FIXED: Ab yeh seedha asal MySQL error ka message frontend alert ko pass karega
    return NextResponse.json(
      { error: err.message || 'Database transaction failed' }, 
      { status: 500 }
    );
  }
}