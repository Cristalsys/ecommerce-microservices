import { Injectable, HttpException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { AxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class ApiGatewayService {
  private readonly authServiceUrl =
    process.env.AUTH_SERVICE_URL ?? 'http://localhost:3000';

  private readonly productServiceUrl =
    process.env.PRODUCT_SERVICE_URL ?? 'http://localhost:3004';

  private readonly orderServiceUrl =
    process.env.ORDER_SERVICE_URL ?? 'http://localhost:3002';

  private readonly inventoryServiceUrl =
    process.env.INVENTORY_SERVICE_URL ?? 'http://localhost:3005';

  private readonly paymentServiceUrl =
    process.env.PAYMENT_SERVICE_URL ?? 'http://localhost:3006';

  constructor(private readonly httpService: HttpService) {}

  private handleHttpError(error: unknown, serviceName: string): never {
    if (error instanceof AxiosError) {
      if (error.response) {
        throw new HttpException(error.response.data, error.response.status);
      }

      throw new HttpException(`${serviceName} is unavailable`, 503);
    }

    throw new HttpException(
      `Unexpected error while communicating with ${serviceName}`,
      500,
    );
  }

  // AUTH SERVICE

  async register(data: Record<string, unknown>) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.authServiceUrl}/auth/register`, data),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Auth Service');
    }
  }

  async login(data: Record<string, unknown>) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.authServiceUrl}/auth/login`, data),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Auth Service');
    }
  }

  async refresh(data: Record<string, unknown>) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.authServiceUrl}/auth/refresh`, data),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Auth Service');
    }
  }

  async logout(data: Record<string, unknown>) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.authServiceUrl}/auth/logout`, data),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Auth Service');
    }
  }

  async getMe(authorization: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.authServiceUrl}/auth/me`, {
          headers: {
            Authorization: authorization,
          },
        }),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Auth Service');
    }
  }

  // PRODUCT SERVICE

  async getProducts(query: Record<string, unknown>) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.productServiceUrl}/products`, {
          params: query,
        }),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Product Service');
    }
  }

  async getProductById(id: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.productServiceUrl}/products/${id}`),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Product Service');
    }
  }

  async createProduct(data: Record<string, unknown>) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.productServiceUrl}/products`, data),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Product Service');
    }
  }

  async updateProduct(id: string, data: Record<string, unknown>) {
    try {
      const response = await firstValueFrom(
        this.httpService.patch(
          `${this.productServiceUrl}/products/${id}`,
          data,
        ),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Product Service');
    }
  }

  async deleteProduct(id: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.delete(`${this.productServiceUrl}/products/${id}`),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Product Service');
    }
  }

  // ORDER SERVICE

  async getOrders() {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.orderServiceUrl}/orders`),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Order Service');
    }
  }

  async getOrderById(id: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.orderServiceUrl}/orders/${id}`),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Order Service');
    }
  }

  async createOrder(data: Record<string, unknown>) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.orderServiceUrl}/orders`, data),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Order Service');
    }
  }

  async updateOrder(id: string, data: Record<string, unknown>) {
    try {
      const response = await firstValueFrom(
        this.httpService.patch(`${this.orderServiceUrl}/orders/${id}`, data),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Order Service');
    }
  }

  async deleteOrder(id: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.delete(`${this.orderServiceUrl}/orders/${id}`),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Order Service');
    }
  }

  // INVENTORY SERVICE

  async getInventory() {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.inventoryServiceUrl}/inventory`),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Inventory Service');
    }
  }

  async getInventoryByProductId(productId: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(
          `${this.inventoryServiceUrl}/inventory/${productId}`,
        ),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Inventory Service');
    }
  }

  async createInventory(data: Record<string, unknown>) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.inventoryServiceUrl}/inventory`, data),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Inventory Service');
    }
  }

  async updateInventory(productId: string, data: Record<string, unknown>) {
    try {
      const response = await firstValueFrom(
        this.httpService.patch(
          `${this.inventoryServiceUrl}/inventory/${productId}`,
          data,
        ),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Inventory Service');
    }
  }

  async deleteInventory(productId: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.delete(
          `${this.inventoryServiceUrl}/inventory/${productId}`,
        ),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Inventory Service');
    }
  }

  // PAYMENT SERVICE

  async createPayment(data: Record<string, unknown>) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.paymentServiceUrl}/payments`, data),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Payment Service');
    }
  }

  async succeedPayment(paymentId: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.paymentServiceUrl}/payments/${paymentId}/succeed`,
        ),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Payment Service');
    }
  }

  async failPayment(paymentId: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.paymentServiceUrl}/payments/${paymentId}/fail`,
        ),
      );

      return response.data;
    } catch (error) {
      this.handleHttpError(error, 'Payment Service');
    }
  }
}
