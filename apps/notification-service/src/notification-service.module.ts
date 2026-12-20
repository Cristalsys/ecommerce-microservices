import { ConfigModule } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { NotificationServiceController } from './notification-service.controller.js';
import { NotificationServiceService } from './notification-service.service.js';
import { RabbitMQModule } from './rabbitmq/rabbitmq.module.js';
import { RabbitMQPublisherService } from './rabbitmq/rabbitmq-publisher.service.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    RabbitMQModule,
    PrismaModule,
  ],
  controllers: [NotificationServiceController],
  providers: [NotificationServiceService, RabbitMQPublisherService],
})
export class NotificationServiceModule {}
