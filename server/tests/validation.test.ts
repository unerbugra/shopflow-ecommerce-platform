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

const validProduct = {
  name: 'Test Product',
  description: 'Test description',
  price: 100,
  stock_quantity: 10,
};

const validRegistration = {
  first_name: 'Test',
  last_name: 'User',
  email: 'test@example.com',
  password: 'TestPassword123',
};

describe('Product Validation', () => {
  it.each([
    ['empty product name', { name: '' }],
    ['invalid description', { description: 123 }],
    ['negative price', { price: -100 }],
    ['invalid price', { price: 'abc' }],
    ['negative stock', { stock_quantity: -5 }],
    ['fractional stock', { stock_quantity: 2.5 }],
  ])('should reject %s', async (_, invalidData) => {
    const response = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validProduct, ...invalidData });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it.each(['abc', '0', '-1', '1.5'])(
    'should reject invalid product ID: %s',
    async (id) => {
      const response = await request(app)
        .get(`/api/products/${id}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    }
  );
});

describe('Registration Validation', () => {
  it.each([
    ['missing first name', { first_name: '' }],
    ['missing last name', { last_name: '' }],
    ['invalid email', { email: 'invalid-email' }],
    ['short password', { password: '123' }],
    ['oversized password', { password: 'a'.repeat(73) }],
    ['invalid phone', { phone: 12345 }],
  ])('should reject %s', async (_, invalidData) => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validRegistration, ...invalidData });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});

describe('Login Validation', () => {
  it('should reject empty credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: '', password: '' });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});

describe('Order Validation', () => {
  it('should reject invalid order status', async () => {
    const response = await request(app)
      .patch('/api/admin/orders/1/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'invalid-status' });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('should reject missing order status', async () => {
    const response = await request(app)
      .patch('/api/admin/orders/1/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('should reject invalid order ID', async () => {
    const response = await request(app)
      .patch('/api/admin/orders/abc/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'completed' });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});

describe('Cart Validation', () => {
  it.each([
    ['invalid product ID', { product_id: -1, quantity: 1 }],
    ['zero quantity', { product_id: 1, quantity: 0 }],
    ['negative quantity', { product_id: 1, quantity: -2 }],
    ['fractional quantity', { product_id: 1, quantity: 1.5 }],
  ])('should reject %s', async (_, invalidData) => {
    const response = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(invalidData);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});