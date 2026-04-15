/**
 * Basic tests for VideoVault backend
 * Run: npm test
 */

const request = require('supertest');
const mongoose = require('mongoose');

// Use in-memory test DB or mock
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://localhost:27017/videovault_test';
process.env.JWT_SECRET = 'test_secret_key_12345';
process.env.NODE_ENV = 'test';

const { app } = require('../server');

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

describe('Health Check', () => {
  it('GET /health returns 200', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
  });
});

describe('Auth Routes', () => {
  const testUser = {
    username: 'testuser1',
    email: 'test1@example.com',
    password: 'Test@12345',
    role: 'editor',
  };

  let token;

  it('POST /api/auth/register - creates user', async () => {
    const res = await request(app).post('/api/auth/register').send(testUser);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    token = res.body.token;
  });

  it('POST /api/auth/register - duplicate email returns 409', async () => {
    const res = await request(app).post('/api/auth/register').send(testUser);
    expect(res.status).toBe(409);
  });

  it('POST /api/auth/login - valid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testUser.email,
      password: testUser.password,
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    token = res.body.token;
  });

  it('POST /api/auth/login - wrong password returns 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testUser.email,
      password: 'WrongPassword1',
    });
    expect(res.status).toBe(401);
  });

  it('GET /api/auth/me - returns current user', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(testUser.email);
  });

  it('GET /api/auth/me - no token returns 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});

describe('Video Routes', () => {
  let token;

  beforeAll(async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'videoeditor',
      email: 'editor@example.com',
      password: 'Editor@12345',
      role: 'editor',
    });
    token = res.body.token;
  });

  it('GET /api/videos - returns video list', async () => {
    const res = await request(app)
      .get('/api/videos')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /api/videos/stats - returns stats', async () => {
    const res = await request(app)
      .get('/api/videos/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.stats).toBeDefined();
  });

  it('GET /api/videos/nonexistent - returns 400 or 404', async () => {
    const res = await request(app)
      .get('/api/videos/nonexistent_id')
      .set('Authorization', `Bearer ${token}`);
    expect([400, 404]).toContain(res.status);
  });
});

describe('Validation', () => {
  it('POST /api/auth/register - weak password returns 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'weakuser',
      email: 'weak@example.com',
      password: 'weak',
    });
    expect(res.status).toBe(400);
  });

  it('POST /api/auth/register - invalid email returns 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'baduser',
      email: 'not-an-email',
      password: 'Strong@12345',
    });
    expect(res.status).toBe(400);
  });
});
