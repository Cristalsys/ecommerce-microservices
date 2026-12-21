import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';

import { ProductServiceService } from './product-service.service.js';
import { PrismaService } from './prisma/prisma.service.js';
import { RedisService } from './redis/redis.service.js';
import { NotFoundException } from '@nestjs/common';

describe('ProductServiceService', () => {
  let service: ProductServiceService;

  const mockPrismaService = {
    product: {
      create: jest.fn<(...args: any[]) => any>(),
      findMany: jest.fn<(...args: any[]) => any>(),
      findUnique: jest.fn<(...args: any[]) => any>(),
      update: jest.fn<(...args: any[]) => any>(),
      delete: jest.fn<(...args: any[]) => any>(),
      count: jest.fn<(...args: any[]) => any>(),
    },
  };

  const mockRedisService = {
    get: jest.fn<(...args: any[]) => any>(),
    set: jest.fn<(...args: any[]) => any>(),
    del: jest.fn<(...args: any[]) => any>(),
    delByPattern: jest.fn<(...args: any[]) => any>(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductServiceService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: RedisService,
          useValue: mockRedisService,
        },
      ],
    }).compile();

    service = module.get<ProductServiceService>(ProductServiceService);

    jest.clearAllMocks();
  });

  describe('createProduct', () => {
    it('should create a product and invalidate products cache', async () => {
      const dto = {
        name: 'Gaming Chair',
        description: 'Comfortable gaming chair',
        price: 199.99,
        stock: 10,
        category: 'Furniture',
        imageUrl: 'https://example.com/chair.jpg',
        isActive: true,
      };

      const createdProduct = {
        id: 'product-123',
        ...dto,
      };

      mockPrismaService.product.create.mockResolvedValue(createdProduct);
      mockRedisService.delByPattern.mockResolvedValue(undefined);

      const result = await service.createProduct(dto);

      expect(result).toEqual(createdProduct);

      expect(mockPrismaService.product.create).toHaveBeenCalledWith({
        data: dto,
      });

      expect(mockRedisService.delByPattern).toHaveBeenCalledWith('products:*');
    });
  });

  describe('getProducts', () => {
    it('should return products from database and cache the result', async () => {
      const query = {
        page: 1,
        limit: 10,
        sortBy: 'createdAt' as const,
        sortOrder: 'desc' as const,
      };

      const products = [
        {
          id: 'product-123',
          name: 'Office Chair',
          price: 149.99,
        },
      ];

      const resultData = {
        data: products,
        meta: {
          total: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
      };

      mockRedisService.get.mockResolvedValue(null);
      mockPrismaService.product.findMany.mockResolvedValue(products);
      mockPrismaService.product.count.mockResolvedValue(1);
      mockRedisService.set.mockResolvedValue(undefined);

      const result = await service.getProducts(query);

      expect(result).toEqual(resultData);

      expect(mockRedisService.get).toHaveBeenCalledWith(
        `products:${JSON.stringify(query)}`,
      );

      expect(mockPrismaService.product.findMany).toHaveBeenCalled();
      expect(mockPrismaService.product.count).toHaveBeenCalled();

      expect(mockRedisService.set).toHaveBeenCalledWith(
        `products:${JSON.stringify(query)}`,
        JSON.stringify(resultData),
        30,
      );
    });

    it('should return cached products without querying database', async () => {
      const query = {
        page: 1,
        limit: 10,
        sortBy: 'createdAt' as const,
        sortOrder: 'desc' as const,
      };

      const cachedResult = {
        data: [
          {
            id: 'product-123',
            name: 'Office Chair',
            price: 149.99,
          },
        ],
        meta: {
          total: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
      };

      mockRedisService.get.mockResolvedValue(JSON.stringify(cachedResult));

      const result = await service.getProducts(query);

      expect(result).toEqual(cachedResult);

      expect(mockPrismaService.product.findMany).not.toHaveBeenCalled();
      expect(mockPrismaService.product.count).not.toHaveBeenCalled();
      expect(mockRedisService.set).not.toHaveBeenCalled();
    });

    it('should apply filters, sorting and pagination', async () => {
      const query = {
        search: 'phone',
        category: 'electronics',
        minPrice: 100,
        maxPrice: 500,
        page: 2,
        limit: 10,
        sortBy: 'price' as const,
        sortOrder: 'asc' as const,
      };

      mockRedisService.get.mockResolvedValue(null);
      mockPrismaService.product.findMany.mockResolvedValue([]);
      mockPrismaService.product.count.mockResolvedValue(0);
      mockRedisService.set.mockResolvedValue(undefined);

      await service.getProducts(query);

      const expectedWhere = {
        isActive: true,
        name: {
          contains: 'phone',
          mode: 'insensitive',
        },
        category: 'electronics',
        price: {
          gte: 100,
          lte: 500,
        },
      };

      expect(mockPrismaService.product.findMany).toHaveBeenCalledWith({
        where: expectedWhere,
        orderBy: {
          price: 'asc',
        },
        skip: 10,
        take: 10,
      });

      expect(mockPrismaService.product.count).toHaveBeenCalledWith({
        where: expectedWhere,
      });
    });
  });

  describe('getProductById', () => {
    it('should return a product from database and cache it', async () => {
      const productId = 'product-123';

      const product = {
        id: productId,
        name: 'Office Chair',
        price: 149.99,
      };

      mockRedisService.get.mockResolvedValue(null);
      mockPrismaService.product.findUnique.mockResolvedValue(product);
      mockRedisService.set.mockResolvedValue(undefined);

      const result = await service.getProductById(productId);

      expect(result).toEqual(product);

      expect(mockRedisService.get).toHaveBeenCalledWith(`product:${productId}`);

      expect(mockPrismaService.product.findUnique).toHaveBeenCalledWith({
        where: { id: productId },
      });

      expect(mockRedisService.set).toHaveBeenCalledWith(
        `product:${productId}`,
        JSON.stringify(product),
        60,
      );
    });

    it('should return cached product without querying database', async () => {
      const productId = 'product-123';

      const cachedProduct = {
        id: productId,
        name: 'Office Chair',
        price: 149.99,
      };

      mockRedisService.get.mockResolvedValue(JSON.stringify(cachedProduct));

      const result = await service.getProductById(productId);

      expect(result).toEqual(cachedProduct);

      expect(mockRedisService.get).toHaveBeenCalledWith(`product:${productId}`);

      expect(mockPrismaService.product.findUnique).not.toHaveBeenCalled();
      expect(mockRedisService.set).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if product does not exist', async () => {
      const productId = 'product-123';

      mockRedisService.get.mockResolvedValue(null);
      mockPrismaService.product.findUnique.mockResolvedValue(null);

      await expect(service.getProductById(productId)).rejects.toThrow(
        NotFoundException,
      );

      expect(mockPrismaService.product.findUnique).toHaveBeenCalledWith({
        where: { id: productId },
      });

      expect(mockRedisService.set).not.toHaveBeenCalled();
    });
  });

  describe('updateProduct', () => {
    it('should update a product and invalidate cache', async () => {
      const productId = 'product-123';

      const dto = {
        name: 'Updated Office Chair',
        price: 179.99,
      };

      const existingProduct = {
        id: productId,
        name: 'Office Chair',
        price: 149.99,
      };

      const updatedProduct = {
        ...existingProduct,
        ...dto,
      };

      mockPrismaService.product.findUnique.mockResolvedValue(existingProduct);
      mockPrismaService.product.update.mockResolvedValue(updatedProduct);
      mockRedisService.delByPattern.mockResolvedValue(undefined);
      mockRedisService.del.mockResolvedValue(undefined);

      const result = await service.updateProduct(productId, dto);

      expect(result).toEqual(updatedProduct);

      expect(mockPrismaService.product.findUnique).toHaveBeenCalledWith({
        where: { id: productId },
      });

      expect(mockPrismaService.product.update).toHaveBeenCalledWith({
        where: { id: productId },
        data: dto,
      });

      expect(mockRedisService.delByPattern).toHaveBeenCalledWith('products:*');
      expect(mockRedisService.del).toHaveBeenCalledWith(`product:${productId}`);
    });

    it('should throw NotFoundException if product does not exist', async () => {
      const productId = 'product-123';

      const dto = {
        name: 'Updated Office Chair',
        price: 179.99,
      };

      mockPrismaService.product.findUnique.mockResolvedValue(null);

      await expect(service.updateProduct(productId, dto)).rejects.toThrow(
        NotFoundException,
      );

      expect(mockPrismaService.product.update).not.toHaveBeenCalled();

      expect(mockRedisService.delByPattern).not.toHaveBeenCalled();
      expect(mockRedisService.del).not.toHaveBeenCalled();
    });
  });
  describe('deleteProduct', () => {
    it('should delete a product and invalidate cache', async () => {
      const productId = 'product-123';

      const existingProduct = {
        id: productId,
        name: 'Office Chair',
        price: 149.99,
      };

      mockPrismaService.product.findUnique.mockResolvedValue(existingProduct);
      mockPrismaService.product.delete.mockResolvedValue(existingProduct);
      mockRedisService.delByPattern.mockResolvedValue(undefined);
      mockRedisService.del.mockResolvedValue(undefined);

      const result = await service.deleteProduct(productId);

      expect(result).toEqual({
        message: 'Product deleted successfully',
      });

      expect(mockPrismaService.product.findUnique).toHaveBeenCalledWith({
        where: { id: productId },
      });

      expect(mockPrismaService.product.delete).toHaveBeenCalledWith({
        where: { id: productId },
      });

      expect(mockRedisService.delByPattern).toHaveBeenCalledWith('products:*');
      expect(mockRedisService.del).toHaveBeenCalledWith(`product:${productId}`);
    });
    it('should throw NotFoundException if product does not exist', async () => {
      const productId = 'product-123';

      mockPrismaService.product.findUnique.mockResolvedValue(null);

      await expect(service.deleteProduct(productId)).rejects.toThrow(
        NotFoundException,
      );

      expect(mockPrismaService.product.delete).not.toHaveBeenCalled();

      expect(mockRedisService.delByPattern).not.toHaveBeenCalled();
      expect(mockRedisService.del).not.toHaveBeenCalled();
    });
  });
});
