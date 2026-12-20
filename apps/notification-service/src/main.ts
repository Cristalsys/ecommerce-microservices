import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

import { NotificationServiceModule } from './notification-service.module.js';

import { setupRabbitMQ } from './rabbitmq/rabbitmq-setup.js';

async function bootstrap() {
  await setupRabbitMQ();

  const app = await NestFactory.create(NotificationServiceModule);

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: [process.env.RABBITMQ_URL ?? 'amqp://admin:secret@localhost:5672'],
      queue: 'notifications_queue',
      noAck: false,
      queueOptions: {
        durable: true,
      },
    },
  });

  await app.startAllMicroservices();

  await app.listen(process.env.PORT ?? 3003);
}

await bootstrap();
