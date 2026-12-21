import 'dotenv/config';

import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ProductServiceModule } from '../../apps/product-service/src/product-service.module.js';
import { PrismaService } from '../../apps/product-service/src/prisma/prisma.service.js';
import { RedisService } from '../../apps/product-service/src/redis/redis.service.js';

describe('Product API (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let redis: RedisService;

  const productName = `E2E Plant ${randomUUID()}`;
  let productId: string;

  beforeAll(async () => {
    const testDatabaseUrl = process.env.TEST_DATABASE_URL;

    if (!testDatabaseUrl) {
      throw new Error('TEST_DATABASE_URL is not defined');
    }

    if (new URL(testDatabaseUrl).pathname !== '/ecommerce_test') {
      throw new Error('E2E tests must use ecommerce_test database');
    }

    process.env.DATABASE_URL = testDatabaseUrl;

    app = await NestFactory.create(ProductServiceModule);

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    prisma = app.get(PrismaService);
    redis = app.get(RedisService);
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({
        where: { name: productName },
      });
    }

    if (redis) {
      if (productId) {
        await redis.del(`product:${productId}`);
      }

      await redis.delByPattern('products:*');
    }

    if (app) {
      await app.close();
    }
  });

  it('should complete the product CRUD flow through HTTP', async () => {
    // 1. Create product
    const createResponse = await request(app.getHttpServer())
      .post('/products')
      .send({
        name: productName,
        description: 'E2E test plant',
        price: 29.99,
        stock: 15,
        category: 'Plants',
        isActive: true,
      })
      .expect(201);

    productId = createResponse.body.id;

    expect(productId).toBeTruthy();
    expect(createResponse.body.name).toBe(productName);
    expect(Number(createResponse.body.price)).toBe(29.99);
    expect(createResponse.body.stock).toBe(15);
    expect(createResponse.body.category).toBe('Plants');

    // 2. Verify product in PostgreSQL
    const savedProduct = await prisma.product.findUnique({
      where: { id: productId },
    });

    expect(savedProduct).not.toBeNull();
    expect(savedProduct?.name).toBe(productName);
    expect(Number(savedProduct?.price)).toBe(29.99);
    expect(savedProduct?.stock).toBe(15);

    // 3. Reject invalid product data
    await request(app.getHttpServer())
      .post('/products')
      .send({
        name: 'A',
        price: -10,
        stock: -5,
        category: 'X',
      })
      .expect(400);

    // 4. Get products with search and pagination
    const query = `/products?search=${encodeURIComponent(productName)}&page=1&limit=10&sortBy=name&sortOrder=asc`;

    const listResponse = await request(app.getHttpServer())
      .get(query)
      .expect(200);

    expect(listResponse.body.data).toHaveLength(1);
    expect(listResponse.body.data[0].id).toBe(productId);
    expect(listResponse.body.meta.total).toBe(1);
    expect(listResponse.body.meta.page).toBe(1);

    // 5. Get products again (Redis cache)
    const cachedListResponse = await request(app.getHttpServer())
      .get(query)
      .expect(200);

    expect(cachedListResponse.body.data).toHaveLength(1);
    expect(cachedListResponse.body.data[0].id).toBe(productId);

    // 6. Get product by ID
    const productResponse = await request(app.getHttpServer())
      .get(`/products/${productId}`)
      .expect(200);

    expect(productResponse.body.id).toBe(productId);
    expect(productResponse.body.name).toBe(productName);

    // 7. Get product again (Redis cache)
    const cachedProductResponse = await request(app.getHttpServer())
      .get(`/products/${productId}`)
      .expect(200);

    expect(cachedProductResponse.body.id).toBe(productId);

    // 8. Update product
    const updateResponse = await request(app.getHttpServer())
      .patch(`/products/${productId}`)
      .send({
        price: 39.99,
        stock: 20,
      })
      .expect(200);

    expect(Number(updateResponse.body.price)).toBe(39.99);
    expect(updateResponse.body.stock).toBe(20);

    // 9. Verify update in PostgreSQL
    const updatedProduct = await prisma.product.findUnique({
      where: { id: productId },
    });

    expect(Number(updatedProduct?.price)).toBe(39.99);
    expect(updatedProduct?.stock).toBe(20);

    // 10. Verify Redis cache invalidation after update
    const updatedProductResponse = await request(app.getHttpServer())
      .get(`/products/${productId}`)
      .expect(200);

    expect(Number(updatedProductResponse.body.price)).toBe(39.99);
    expect(updatedProductResponse.body.stock).toBe(20);

    const updatedListResponse = await request(app.getHttpServer())
      .get(query)
      .expect(200);

    expect(Number(updatedListResponse.body.data[0].price)).toBe(39.99);
    expect(updatedListResponse.body.data[0].stock).toBe(20);

    // 11. Delete product
    const deleteResponse = await request(app.getHttpServer())
      .delete(`/products/${productId}`)
      .expect(200);

    expect(deleteResponse.body.message).toBe('Product deleted successfully');

    // 12. Verify deletion in PostgreSQL
    const deletedProduct = await prisma.product.findUnique({
      where: { id: productId },
    });

    expect(deletedProduct).toBeNull();

    // 13. Getting deleted product must return 404
    await request(app.getHttpServer())
      .get(`/products/${productId}`)
      .expect(404);

    // 14. Verify deleted product is absent from the list
    const finalListResponse = await request(app.getHttpServer())
      .get(query)
      .expect(200);

    expect(finalListResponse.body.data).toHaveLength(0);
    expect(finalListResponse.body.meta.total).toBe(0);
  });
});
