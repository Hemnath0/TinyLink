// Set in-memory DB before requiring app
process.env.DATABASE_URL = ':memory:';
process.env.BASE_URL = 'http://localhost';

const request = require('supertest');
const app = require('../server');

describe('TinyLink API', () => {
  test('GET /healthz returns ok', async () => {
    const res = await request(app).get('/healthz').expect(200);
    expect(res.body).toHaveProperty('ok', true);
  });

  test('Create link and handle duplicate codes, redirect increments clicks, and delete', async () => {
    // create with custom code
    const payload = { url: 'https://example.com', code: 'ABC123' };
    const createRes = await request(app).post('/api/links').send(payload).expect(201);
    expect(createRes.body).toHaveProperty('code', 'ABC123');

    // duplicate should return 409
    await request(app).post('/api/links').send(payload).expect(409);

    // redirect should 302 and increment clicks
    const redirectRes = await request(app).get('/ABC123').expect(302);
    expect(redirectRes.headers).toHaveProperty('location', 'https://example.com');

    // stats should show clicks = 1
    const statsRes = await request(app).get('/api/links/ABC123').expect(200);
    expect(statsRes.body).toHaveProperty('clicks', 1);

    // delete
    await request(app).delete('/api/links/ABC123').expect(200);

    // after deletion, redirect returns 404
    await request(app).get('/ABC123').expect(404);
  });
});
