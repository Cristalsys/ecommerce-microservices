import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Controller('health')
export class HealthController {
  private readonly services = [
    {
      name: 'auth',
      url: process.env.AUTH_SERVICE_URL ?? 'http://localhost:3000',
    },
    {
      name: 'product',
      url: process.env.PRODUCT_SERVICE_URL ?? 'http://localhost:3004',
    },
    {
      name: 'order',
      url: process.env.ORDER_SERVICE_URL ?? 'http://localhost:3002',
    },
    {
      name: 'inventory',
      url: process.env.INVENTORY_SERVICE_URL ?? 'http://localhost:3005',
    },
    {
      name: 'payment',
      url: process.env.PAYMENT_SERVICE_URL ?? 'http://localhost:3006',
    },
  ];

  constructor(private readonly httpService: HttpService) {}

  @Get('live')
  checkLiveness() {
    return {
      status: 'ok',
      service: 'api-gateway',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  async checkReadiness() {
    const results = await Promise.all(
      this.services.map(async (service) => {
        try {
          await firstValueFrom(
            this.httpService.get(`${service.url}/health/live`, {
              timeout: 3000,
            }),
          );

          return {
            service: service.name,
            status: 'up',
          };
        } catch {
          return {
            service: service.name,
            status: 'down',
          };
        }
      }),
    );

    const isReady = results.every((result) => result.status === 'up');

    const response = {
      status: isReady ? 'ok' : 'error',
      service: 'api-gateway',
      timestamp: new Date().toISOString(),
      dependencies: results,
    };

    if (!isReady) {
      throw new ServiceUnavailableException(response);
    }

    return response;
  }
}
