import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from './prisma/prisma.service.js';
import { CreateProductDto } from './products/dto/create-product.dto.js';
import { UpdateProductDto } from './products/dto/update-product.dto.js';
import { QueryProductsDto } from './products/dto/query-products.dto.js';

import { RedisService } from './redis/redis.service.js';

@Injectable()
export class ProductServiceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async createProduct(dto: CreateProductDto) {
    const product = await this.prisma.product.create({
      data: {
        name: dto.name,
        description: dto.description,
        price: dto.price,
        stock: dto.stock,
        category: dto.category,
        imageUrl: dto.imageUrl,
        isActive: dto.isActive,
      },
    });

    await this.redis.delByPattern('products:*');

    return product;
  }

  async getProducts(query: QueryProductsDto) {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      page,
      limit,
      sortBy,
      sortOrder,
    } = query;

    const cacheKey = `products:${JSON.stringify(query)}`;

    const cachedProducts = await this.redis.get(cacheKey);

    if (cachedProducts) {
      return JSON.parse(cachedProducts);
    }

    const where = {
      isActive: true,
      ...(search && {
        name: {
          contains: search,
          mode: 'insensitive' as const,
        },
      }),
      ...(category && { category }),
      ...((minPrice !== undefined || maxPrice !== undefined) && {
        price: {
          ...(minPrice !== undefined && { gte: minPrice }),
          ...(maxPrice !== undefined && { lte: maxPrice }),
        },
      }),
    };

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: {
          [sortBy]: sortOrder,
        },
        skip: (page - 1) * limit,
        take: limit,
      }),

      this.prisma.product.count({ where }),
    ]);

    const result = {
      data: products,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };

    await this.redis.set(cacheKey, JSON.stringify(result), 30);

    return result;
  }

  async getProductById(id: string) {
    const cacheKey = `product:${id}`;

    const cachedProduct = await this.redis.get(cacheKey);

    if (cachedProduct) {
      return JSON.parse(cachedProduct);
    }

    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    await this.redis.set(cacheKey, JSON.stringify(product), 60);

    return product;
  }

  async updateProduct(id: string, dto: UpdateProductDto) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const updatedProduct = await this.prisma.product.update({
      where: { id },
      data: dto,
    });

    await this.redis.delByPattern('products:*');
    await this.redis.del(`product:${id}`);

    return updatedProduct;
  }

  async deleteProduct(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    await this.prisma.product.delete({
      where: { id },
    });

    await this.redis.delByPattern('products:*');
    await this.redis.del(`product:${id}`);

    return {
      message: 'Product deleted successfully',
    };
  }
}
