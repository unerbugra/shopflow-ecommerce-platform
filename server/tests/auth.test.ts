import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

const { TEST_SECRET } = vi.hoisted(() => {
  const TEST_SECRET = 'shopflow-test-secret';
  process.env.JWT_SECRET = TEST_SECRET;

  return { TEST_SECRET };
});

vi.mock('../db.js', () => ({
  query: vi.fn(),
  pool: {
    connect: vi.fn(),
  },
}));

import app from '../app.js';
import { query } from '../db.js';

const adminToken = jwt.sign(
  { id: 1, email: 'admin@example.com', role: 'admin' },
  TEST_SECRET,
  { expiresIn: '1h' }
);

const customerToken = jwt.sign(
  { id: 2, email: 'customer@example.com', role: 'customer' },
  TEST_SECRET,
  { expiresIn: '1h' }
);

describe('Authentication', () => {
  it('should reject requests without a token', async () => {
    const response = await request(app)
      .get('/api/auth/verify');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('should reject requests with an invalid token', async () => {
    const response = await request(app)
      .get('/api/auth/verify')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('should reject expired tokens', async () => {
    const expiredToken = jwt.sign(
      { id: 2, role: 'customer' },
      TEST_SECRET,
      { expiresIn: -1 }
    );

    const response = await request(app)
      .get('/api/auth/verify')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('should accept a valid token', async () => {
    const response = await request(app)
      .get('/api/auth/verify')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.user.id).toBe(2);
    expect(response.body.user.role).toBe('customer');
  });
});

describe('Authorization', () => {
  it('should reject unauthenticated access to admin orders', async () => {
    const response = await request(app)
      .get('/api/admin/orders');

    expect(response.status).toBe(401);
  });

  it('should prevent customers from accessing admin orders', async () => {
    const response = await request(app)
      .get('/api/admin/orders')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(response.status).toBe(403);
  });

  it('should allow admins to access admin orders', async () => {
    vi.mocked(query).mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
      command: 'SELECT',
      oid: 0,
      fields: [],
    });

    const response = await request(app)
      .get('/api/admin/orders')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toEqual([]);
  });

  it('should prevent customers from creating products', async () => {
    const response = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Test Product',
        description: 'Test description',
        price: 100,
        stock_quantity: 10,
      });

    expect(response.status).toBe(403);
  });

  it('should prevent customers from updating products', async () => {
    const response = await request(app)
      .put('/api/products/1')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Updated Product',
        description: 'Test description',
        price: 150,
        stock_quantity: 10,
      });

    expect(response.status).toBe(403);
  });

  it('should prevent customers from deleting products', async () => {
    const response = await request(app)
      .delete('/api/products/1')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(response.status).toBe(403);
  });

  it('should prevent customers from updating order status', async () => {
    const response = await request(app)
      .patch('/api/admin/orders/1/status')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ status: 'completed' });

    expect(response.status).toBe(403);
  });
});