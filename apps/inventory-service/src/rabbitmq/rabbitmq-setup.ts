import { Logger } from '@nestjs/common';
import amqp from 'amqplib';

const logger = new Logger('InventoryRabbitMQSetup');

export async function setupRabbitMQ() {
  const rabbitMQUrl =
    process.env.RABBITMQ_URL ?? 'amqp://admin:secret@localhost:5672';

  const connection = await amqp.connect(rabbitMQUrl);
  const channel = await connection.createChannel();

  // Main exchange
  await channel.assertExchange('inventory_exchange', 'direct', {
    durable: true,
  });

  // Main queue
  await channel.assertQueue('inventory_queue', {
    durable: true,
  });

  await channel.bindQueue('inventory_queue', 'inventory_exchange', 'inventory');

  // Retry exchange
  await channel.assertExchange('inventory_retry_exchange', 'direct', {
    durable: true,
  });

  // Retry queue
  await channel.assertQueue('inventory_retry_queue', {
    durable: true,
    messageTtl: 5000,
    deadLetterExchange: 'inventory_exchange',
    deadLetterRoutingKey: 'inventory',
  });

  await channel.bindQueue(
    'inventory_retry_queue',
    'inventory_retry_exchange',
    'retry',
  );

  // Dead Letter Exchange
  await channel.assertExchange('inventory_dlq_exchange', 'direct', {
    durable: true,
  });

  // Dead Letter Queue
  await channel.assertQueue('inventory_dlq', {
    durable: true,
  });

  await channel.bindQueue('inventory_dlq', 'inventory_dlq_exchange', 'failed');

  logger.log('RabbitMQ queues configured successfully');

  await channel.close();
  await connection.close();
}
