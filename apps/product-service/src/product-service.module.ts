import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { ProductServiceController } from './product-service.controller.js';
import { ProductServiceService } from './product-service.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RedisModule } from './redis/redis.module.js';
import { HealthController } from './health/health.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    RedisModule,
  ],
  controllers: [ProductServiceController, HealthController],
  providers: [ProductServiceService],
})
export class ProductServiceModule {}
