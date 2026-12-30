import bcrypt from 'bcrypt';
import { pool } from '../db.js';

async function seedDemo() {
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD;
  const customerPassword = process.env.DEMO_CUSTOMER_PASSWORD;

  if (!adminPassword || !customerPassword) {
    throw new Error('Demo passwords must be configured.');
  }

  const adminHash = await bcrypt.hash(adminPassword, 10);
  const customerHash = await bcrypt.hash(customerPassword, 10);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existing = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM customers) AS customers,
        (SELECT COUNT(*) FROM orders) AS orders
    `);

    if (
      Number(existing.rows[0].customers) > 0 ||
      Number(existing.rows[0].orders) > 0
    ) {
      throw new Error('Demo seed requires an empty customers and orders database.');
    }

    await client.query(
      `INSERT INTO customers
        (first_name, last_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)`,
      ['Demo', 'Admin', 'admin@shopflow.example', adminHash, 'admin']
    );

    const customerResult = await client.query(
      `INSERT INTO customers
        (first_name, last_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      ['Demo', 'Customer', 'customer@shopflow.example', customerHash, 'customer']
    );

    const customerId = customerResult.rows[0].id;

    const productResult = await client.query(`
      SELECT id, price
      FROM products
      WHERE stock_quantity >= 2
      ORDER BY id
      LIMIT 7
    `);

    const products = productResult.rows;

    if (products.length < 7) {
      throw new Error('Run the product seed before the demo seed.');
    }

    const statuses = [
      'pending',
      'pending',
      'processing',
      'processing',
      'completed',
      'completed',
      'cancelled',
    ];

    for (let i = 0; i < statuses.length; i++) {
      const product = products[i];
      const quantity = i % 2 === 0 ? 1 : 2;

      const orderResult = await client.query(
        `INSERT INTO orders
          (customer_id, order_date, total_amount, status)
         VALUES (
           $1,
           CURRENT_TIMESTAMP - ($2::integer * INTERVAL '1 day'),
           $3::numeric * $4::integer,
           $5
         )
         RETURNING id`,
        [
          customerId,
          i,
          product.price,
          quantity,
          statuses[i],
        ]
      );

      await client.query(
        `INSERT INTO order_items
          (order_id, product_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`,
        [
          orderResult.rows[0].id,
          product.id,
          quantity,
          product.price,
        ]
      );
    }

    await client.query('COMMIT');

    console.log('Demo accounts and 7 orders created successfully.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

seedDemo()
  .catch((error) => {
    console.error('Demo seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });