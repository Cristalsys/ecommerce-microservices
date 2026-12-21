import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, finalize } from 'rxjs';

import { MetricsService } from './metrics.service.js';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metricsService: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();

    // Do not count Prometheus scraping requests.
    if (request.originalUrl.split('?')[0] === '/api/metrics') {
      return next.handle();
    }

    const startTime = process.hrtime.bigint();

    const method = request.method;
    const route = request.route?.path
      ? `${request.baseUrl}${request.route.path}`
      : 'unmatched';

    return next.handle().pipe(
      finalize(() => {
        const duration =
          Number(process.hrtime.bigint() - startTime) / 1_000_000_000;

        this.metricsService.observeRequest(
          method,
          route,
          response.statusCode,
          duration,
        );
      }),
    );
  }
}
