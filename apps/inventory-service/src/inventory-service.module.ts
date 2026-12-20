import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { InventoryServiceController } from './inventory-service.controller.js';
import { InventoryServiceService } from './inventory-service.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RabbitMQPublisherService } from './rabbitmq/rabbitmq-publisher.service.js';
import { InventoryEventsController } from './events/inventory-events.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
  ],
  controllers: [InventoryServiceController, InventoryEventsController],
  providers: [InventoryServiceService, RabbitMQPublisherService],
})
export class InventoryServiceModule {}
