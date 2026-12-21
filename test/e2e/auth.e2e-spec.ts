import 'dotenv/config';

import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AuthServiceModule } from '../../apps/auth-service/src/auth-service.module.js';
import { PrismaService } from '../../apps/auth-service/src/prisma/prisma.service.js';

describe('Auth API (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const email = `e2e-${randomUUID()}@example.com`;
  const password = 'E2ETestPassword123!';

  beforeAll(async () => {
    const testDatabaseUrl = process.env.TEST_DATABASE_URL;

    if (!testDatabaseUrl) {
      throw new Error('TEST_DATABASE_URL is not defined');
    }

    if (new URL(testDatabaseUrl).pathname !== '/ecommerce_test') {
      throw new Error('E2E tests must use ecommerce_test database');
    }

    if (!process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET) {
      throw new Error('JWT secrets are not configured');
    }

    process.env.DATABASE_URL = testDatabaseUrl;

    app = await NestFactory.create(AuthServiceModule);

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({
        where: { email },
      });
    }

    if (app) {
      await app.close();
    }
  });

  it('should complete the authentication flow through HTTP', async () => {
    // 1. Register
    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email,
        password,
        firstName: 'E2E',
        lastName: 'Test',
      })
      .expect(201);

    expect(registerResponse.body.email).toBe(email);

    // 2. Reject duplicate registration
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password })
      .expect(409);

    // 3. Login
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(201);

    const accessToken = loginResponse.body.accessToken;
    let refreshToken = loginResponse.body.refreshToken;

    expect(accessToken).toBeTruthy();
    expect(refreshToken).toBeTruthy();

    // 4. Reject access without JWT
    await request(app.getHttpServer()).get('/auth/me').expect(401);

    // 5. Get profile with JWT
    const profileResponse = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(profileResponse.body.email).toBe(email);

    // 6. Refresh tokens
    const refreshResponse = await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken })
      .expect(201);

    expect(refreshResponse.body.accessToken).toBeTruthy();
    expect(refreshResponse.body.refreshToken).toBeTruthy();

    refreshToken = refreshResponse.body.refreshToken;

    // 7. Logout
    await request(app.getHttpServer())
      .post('/auth/logout')
      .send({ refreshToken })
      .expect(201);

    // 8. Refresh after logout must fail
    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken })
      .expect(401);
  });
});
