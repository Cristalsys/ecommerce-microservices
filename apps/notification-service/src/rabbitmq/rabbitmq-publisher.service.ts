import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import amqp from 'amqplib';

@Injectable()
export class RabbitMQPublisherService implements OnModuleInit, OnModuleDestroy {
  private connection: any;
  private channel: any;

  async onModuleInit() {
    const rabbitMQUrl =
      process.env.RABBITMQ_URL ?? 'amqp://admin:secret@localhost:5672';

    this.connection = await amqp.connect(rabbitMQUrl);

    this.channel = await this.connection.createConfirmChannel();
  }

  async onModuleDestroy() {
    await this.channel?.close();
    await this.connection?.close();
  }

  private async publish(
    exchange: string,
    routingKey: string,
    content: Buffer,
    retryCount: number,
  ) {
    await new Promise<void>((resolve, reject) => {
      this.channel.publish(
        exchange,
        routingKey,
        content,
        {
          persistent: true,
          headers: {
            'x-retry-count': retryCount,
          },
        },
        (error: Error | null) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        },
      );
    });
  }

  async publishToRetry(content: Buffer, retryCount: number) {
    await this.publish(
      'notifications_retry_exchange',
      'retry',
      content,
      retryCount,
    );
  }

  async publishToDlq(content: Buffer, retryCount: number) {
    await this.publish(
      'notifications_dlq_exchange',
      'failed',
      content,
      retryCount,
    );
  }
}
