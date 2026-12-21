import 'dotenv/config';

import { randomUUID } from 'node:crypto';
import { ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AuthService } from '../../apps/auth-service/src/auth/auth.service.js';
import { PrismaService } from '../../apps/auth-service/src/prisma/prisma.service.js';

describe('AuthService integration tests', () => {
  let prisma: PrismaService;
  let authService: AuthService;

  const email = `integration-${randomUUID()}@example.com`;
  const password = 'IntegrationTest123!';

  beforeAll(async () => {
    const testDatabaseUrl = process.env.TEST_DATABASE_URL;

    if (!testDatabaseUrl) {
      throw new Error('TEST_DATABASE_URL is not defined');
    }

    const databaseName = new URL(testDatabaseUrl).pathname;

    if (databaseName !== '/ecommerce_test') {
      throw new Error('Integration tests must use ecommerce_test database');
    }

    if (!process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET) {
      throw new Error('JWT secrets are not configured');
    }

    process.env.DATABASE_URL = testDatabaseUrl;

    prisma = new PrismaService();
    await prisma.$connect();

    const jwtService = new JwtService({});
    authService = new AuthService(prisma, jwtService);
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({
        where: { email },
      });

      await prisma.$disconnect();
    }
  });

  it('should register, login, reject duplicate registration and logout', async () => {
    // 1. Register
    const registeredUser = await authService.register({
      email,
      password,
      firstName: 'Integration',
      lastName: 'Test',
    });

    expect(registeredUser.email).toBe(email);

    // 2. Verify user in PostgreSQL
    const storedUser = await prisma.user.findUnique({
      where: { email },
    });

    expect(storedUser).not.toBeNull();
    expect(storedUser!.password).not.toBe(password);

    expect(await argon2.verify(storedUser!.password, password)).toBe(true);

    // 3. Reject duplicate registration
    await expect(
      authService.register({ email, password }),
    ).rejects.toBeInstanceOf(ConflictException);

    // 4. Login
    const loginResult = await authService.login({
      email,
      password,
    });

    expect(loginResult.accessToken).toBeTruthy();
    expect(loginResult.refreshToken).toBeTruthy();

    // 5. Verify refresh token hash in PostgreSQL
    const userAfterLogin = await prisma.user.findUnique({
      where: { email },
    });

    expect(userAfterLogin?.refreshTokenHash).toBeTruthy();

    expect(
      await argon2.verify(
        userAfterLogin!.refreshTokenHash!,
        loginResult.refreshToken,
      ),
    ).toBe(true);

    // 6. Logout
    await authService.logout({
      refreshToken: loginResult.refreshToken,
    });

    const userAfterLogout = await prisma.user.findUnique({
      where: { email },
    });

    expect(userAfterLogout?.refreshTokenHash).toBeNull();
  });
});
