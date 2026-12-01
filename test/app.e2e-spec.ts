import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { createTestApp } from './create-test-app.js';

describe('AppController (e2e)', () => {
  let app: NestNodeApplication;

  beforeEach(async () => {
    app = await createTestApp({ imports: [AppModule] });
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/v1', () => {
    return request(app.getHttpServer())
      .get('/api/v1')
      .expect(200)
      .expect('Hello World!');
  });
});
