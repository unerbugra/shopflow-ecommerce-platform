import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

const { TEST_SECRET, mockClient, mockConnect } = vi.hoisted(() => {
  const TEST_SECRET = 'shopflow-test-secret';
  process.env.JWT_SECRET = TEST_SECRET;

  const mockClient = {
    query: vi.fn(),
    release: vi.fn(),
  };

  const mockConnect = vi.fn();

  return { TEST_SECRET, mockClient, mockConnect };
});

vi.mock('../db.js', () => ({
  query: vi.fn(),
  pool: {
    connect: mockConnect,
  },
}));

import app from '../app.js';

const customerToken = jwt.sign(
  { id: 2, email: 'customer@example.com', role: 'customer' },
  TEST_SECRET,
  { expiresIn: '1h' }
);

const cartItem = {
  product_id: 1,
  quantity: 2,
};

const product = {
  id: 1,
  name: 'Test Product',
  price: '100.00',
  stock_quantity: 10,
};

beforeEach(() => {
  vi.resetAllMocks();
  mockConnect.mockResolvedValue(mockClient);
  mockClient.query.mockResolvedValue({ rows: [] });
});

describe('Order Creation', () => {
  it('should reject checkout without authentication', async () => {
    const response = await request(app)
      .post('/api/orders');

    expect(response.status).toBe(401);
    expect(mockConnect).not.toHaveBeenCalled();
  });

  it('should reject checkout with an empty cart', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Sepetiniz boş.');
    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
    expect(mockClient.query).not.toHaveBeenCalledWith('COMMIT');
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it('should reject checkout when a product does not exist', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [cartItem] })
      .mockResolvedValueOnce({ rows: [] });

    const response = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
    expect(mockClient.query).not.toHaveBeenCalledWith('COMMIT');
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it('should reject checkout when stock is insufficient', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [cartItem] })
      .mockResolvedValueOnce({
        rows: [{ ...product, stock_quantity: 1 }],
      });

    const response = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain('yeterli stok yok');
    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
    expect(mockClient.query).not.toHaveBeenCalledWith('COMMIT');
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it('should create an order using database prices and update stock', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [cartItem] })
      .mockResolvedValueOnce({ rows: [product] })
      .mockResolvedValueOnce({
        rows: [{ total_amount: '200.00' }],
      })
      .mockResolvedValueOnce({
        rows: [{ id: 10 }],
      });

    const response = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        total_amount: 1,
        price: 1,
        items: [
          { product_id: 1, quantity: 2, unit_price: 1 },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.order_id).toBe(10);

    // Transaction begins
    expect(mockClient.query).toHaveBeenNthCalledWith(
      1,
      'BEGIN'
    );

    // Customer cart is locked
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.stringContaining('FOR UPDATE'),
      [2]
    );

    // Product is locked
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.stringContaining('FOR UPDATE'),
      [1]
    );

    // Total calculation uses database prices
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.stringContaining('jsonb_to_recordset'),
      [
        JSON.stringify([
          {
            product_id: 1,
            quantity: 2,
            unit_price: '100.00',
          },
        ]),
      ]
    );

    // Order is created with the calculated total
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO orders'),
      [2, '200.00', 'pending']
    );

    // Order item uses the database price
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO order_items'),
      [10, 1, 2, '100.00']
    );

    // Stock is reduced
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE products'),
      [2, 1]
    );

    // Only purchased items are removed from the cart
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.stringContaining('DELETE FROM cart_items'),
      [2, [1]]
    );

    expect(mockClient.query).toHaveBeenLastCalledWith('COMMIT');
    expect(mockClient.query).not.toHaveBeenCalledWith('ROLLBACK');
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it('should rollback the transaction when stock update fails', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [cartItem] })
      .mockResolvedValueOnce({ rows: [product] })
      .mockResolvedValueOnce({
        rows: [{ total_amount: '200.00' }],
      })
      .mockResolvedValueOnce({
        rows: [{ id: 10 }],
      })
      .mockResolvedValueOnce({ rows: [] })
      .mockRejectedValueOnce(new Error('Stock update failed'));

    const response = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(mockClient.query).toHaveBeenLastCalledWith('ROLLBACK');
    expect(mockClient.query).not.toHaveBeenCalledWith('COMMIT');
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it('should handle database connection failures', async () => {
    mockConnect.mockRejectedValueOnce(
      new Error('Database connection failed')
    );

    const response = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(mockClient.query).not.toHaveBeenCalled();
    expect(mockClient.release).not.toHaveBeenCalled();
  });
});