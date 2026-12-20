import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

import { InventoryServiceModule } from './inventory-service.module.js';
import { setupRabbitMQ } from './rabbitmq/rabbitmq-setup.js';

async function bootstrap() {
  await setupRabbitMQ();

  const app = await NestFactory.create(InventoryServiceModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: [process.env.RABBITMQ_URL ?? 'amqp://admin:secret@localhost:5672'],
      queue: 'inventory_queue',
      noAck: false,
      queueOptions: {
        durable: true,
      },
    },
  });

  await app.startAllMicroservices();

  await app.listen(process.env.PORT ?? 3005);
}

await bootstrap();
