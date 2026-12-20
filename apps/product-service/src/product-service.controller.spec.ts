import { Test, TestingModule } from '@nestjs/testing';
import { ProductServiceController } from './product-service.controller.js';
import { ProductServiceService } from './product-service.service.js';
import { jest } from '@jest/globals';

describe('ProductServiceController', () => {
  let controller: ProductServiceController;

  const mockProductService = {
    getProducts: jest.fn<(...args: any[]) => any>(),
    getProductById: jest.fn<(...args: any[]) => any>(),
    createProduct: jest.fn<(...args: any[]) => any>(),
    updateProduct: jest.fn<(...args: any[]) => any>(),
    deleteProduct: jest.fn<(...args: any[]) => any>(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductServiceController],
      providers: [
        {
          provide: ProductServiceService,
          useValue: mockProductService,
        },
      ],
    }).compile();

    controller = module.get<ProductServiceController>(ProductServiceController);

    jest.clearAllMocks();
  });

  describe('getProducts', () => {
    it('should return products from service', async () => {
      const query = {
        page: 1,
        limit: 10,
        sortBy: 'createdAt' as const,
        sortOrder: 'desc' as const,
      };

      const products = [
        {
          id: '1',
          name: 'Office Chair',
          price: 149.99,
        },
      ];

      mockProductService.getProducts.mockResolvedValue(products);

      const result = await controller.getProducts(query);

      expect(result).toEqual(products);
      expect(mockProductService.getProducts).toHaveBeenCalledWith(query);
      expect(mockProductService.getProducts).toHaveBeenCalledTimes(1);
    });
  });

  describe('getProductById', () => {
    it('should return a product by id', async () => {
      const productId = 'product-123';

      const product = {
        id: productId,
        name: 'Office Chair',
        price: 149.99,
      };

      mockProductService.getProductById.mockResolvedValue(product);

      const result = await controller.getProductById(productId);

      expect(result).toEqual(product);
      expect(mockProductService.getProductById).toHaveBeenCalledWith(productId);
      expect(mockProductService.getProductById).toHaveBeenCalledTimes(1);
    });
  });

  describe('createProduct', () => {
    it('should create a product', async () => {
      const dto = {
        name: 'Gaming Chair',
        description: 'Comfortable gaming chair',
        price: 199.99,
        stock: 10,
        category: 'Furniture',
      };

      const createdProduct = {
        id: 'product-456',
        ...dto,
      };

      mockProductService.createProduct.mockResolvedValue(createdProduct);

      const result = await controller.createProduct(dto);

      expect(result).toEqual(createdProduct);
      expect(mockProductService.createProduct).toHaveBeenCalledWith(dto);
      expect(mockProductService.createProduct).toHaveBeenCalledTimes(1);
    });
  });
});
