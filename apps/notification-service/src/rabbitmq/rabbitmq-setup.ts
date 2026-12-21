import { Logger } from '@nestjs/common';
import amqp from 'amqplib';

const logger = new Logger('NotificationRabbitMQSetup');

export async function setupRabbitMQ() {
  const rabbitMQUrl =
    process.env.RABBITMQ_URL ?? 'amqp://admin:secret@localhost:5672';

  const connection = await amqp.connect(rabbitMQUrl);

  const channel = await connection.createChannel();

  // Main exchange
  await channel.assertExchange('notifications_exchange', 'direct', {
    durable: true,
  });

  // Main queue
  await channel.assertQueue('notifications_queue', {
    durable: true,
  });

  await channel.bindQueue(
    'notifications_queue',
    'notifications_exchange',
    'notifications',
  );

  // Retry exchange
  await channel.assertExchange('notifications_retry_exchange', 'direct', {
    durable: true,
  });

  // Retry queue
  await channel.assertQueue('notifications_retry_queue', {
    durable: true,
    messageTtl: 5000,
    deadLetterExchange: 'notifications_exchange',
    deadLetterRoutingKey: 'notifications',
  });

  await channel.bindQueue(
    'notifications_retry_queue',
    'notifications_retry_exchange',
    'retry',
  );

  // Dead Letter Exchange
  await channel.assertExchange('notifications_dlq_exchange', 'direct', {
    durable: true,
  });

  // Dead Letter Queue
  await channel.assertQueue('notifications_dlq', {
    durable: true,
  });

  await channel.bindQueue(
    'notifications_dlq',
    'notifications_dlq_exchange',
    'failed',
  );

  logger.log('RabbitMQ queues configured successfully');

  await channel.close();
  await connection.close();
}
