import request from 'supertest';
import { createApp } from '../../server/src/presentation/app.js';

test('GET /api/health returns ok', async () => {
  const app = createApp();
  const res = await request(app).get('/api/health');
  expect(res.status).toBe(200);
  expect(res.body).toHaveProperty('ok', true);
  expect(res.body).toHaveProperty('service', 'parentvoice-api');
});
