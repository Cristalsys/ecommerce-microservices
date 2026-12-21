import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload, Ctx } from '@nestjs/microservices';

import { NotificationServiceService } from './notification-service.service.js';
import { RabbitMQPublisherService } from './rabbitmq/rabbitmq-publisher.service.js';

@Controller()
export class NotificationServiceController {
  private readonly logger = new Logger(NotificationServiceController.name);

  constructor(
    private readonly notificationServiceService: NotificationServiceService,
    private readonly rabbitMQPublisher: RabbitMQPublisherService,
  ) {}

  @EventPattern('order.created')
  async handleOrderCreated(@Payload() data: any, @Ctx() context: any) {
    const channel = context.getChannelRef();
    const message = context.getMessage();
    const retryCount = Number(
      message.properties.headers?.['x-retry-count'] ?? 0,
    );

    try {
      if (!data.eventId) {
        throw new Error('Event ID is missing');
      }

      const isNewEvent =
        await this.notificationServiceService.markEventAsProcessed(
          data.eventId,
          'order.created',
        );

      if (!isNewEvent) {
        this.logger.warn(`Duplicate event ignored: ${data.eventId}`);
        channel.ack(message);
        return;
      }

      this.logger.log(`Processing order.created. Event ID: ${data.eventId}`);

      // Placeholder for notification logic
      this.logger.log('Order notification processed successfully');

      channel.ack(message);
    } catch (error) {
      this.logger.error(
        'Failed to process order.created',
        error instanceof Error ? error.stack : String(error),
      );

      if (retryCount < 2) {
        await this.rabbitMQPublisher.publishToRetry(
          message.content,
          retryCount + 1,
        );

        this.logger.warn(`Message sent to retry. Retry: ${retryCount + 1}`);
      } else {
        await this.rabbitMQPublisher.publishToDlq(message.content, retryCount);

        this.logger.warn('Message sent to DLQ');
      }

      channel.ack(message);
    }
  }

  @EventPattern('order.cancelled')
  async handleOrderCancelled(@Payload() data: any, @Ctx() context: any) {
    const channel = context.getChannelRef();
    const message = context.getMessage();
    const retryCount = Number(
      message.properties.headers?.['x-retry-count'] ?? 0,
    );

    try {
      if (!data.eventId) {
        throw new Error('Event ID is missing');
      }

      const isNewEvent =
        await this.notificationServiceService.markEventAsProcessed(
          data.eventId,
          'order.cancelled',
        );

      if (!isNewEvent) {
        this.logger.warn(`Duplicate event ignored: ${data.eventId}`);
        channel.ack(message);
        return;
      }

      this.logger.log(`Processing order.cancelled. Event ID: ${data.eventId}`);

      // Placeholder for notification logic
      this.logger.log('Cancellation notification processed successfully');

      channel.ack(message);
    } catch (error) {
      this.logger.error(
        'Failed to process order.cancelled',
        error instanceof Error ? error.stack : String(error),
      );

      if (retryCount < 2) {
        await this.rabbitMQPublisher.publishToRetry(
          message.content,
          retryCount + 1,
        );

        this.logger.warn(`Message sent to retry. Retry: ${retryCount + 1}`);
      } else {
        await this.rabbitMQPublisher.publishToDlq(message.content, retryCount);

        this.logger.warn('Message sent to DLQ');
      }

      channel.ack(message);
    }
  }
}
