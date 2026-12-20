import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';

const rabbitMQUrl =
  process.env.RABBITMQ_URL ?? 'amqp://admin:secret@localhost:5672';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'NOTIFICATION_SERVICE',
        transport: Transport.RMQ,
        options: {
          urls: [rabbitMQUrl],
          queue: 'notifications_queue',
          queueOptions: {
            durable: true,
          },
        },
      },
      {
        name: 'INVENTORY_SERVICE',
        transport: Transport.RMQ,
        options: {
          urls: [rabbitMQUrl],
          queue: 'inventory_queue',
          queueOptions: {
            durable: true,
          },
        },
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class RabbitMQModule {}
