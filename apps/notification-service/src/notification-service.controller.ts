import { Controller } from '@nestjs/common';
import { NotificationServiceService } from './notification-service.service.js';
import { EventPattern, Payload, Ctx } from '@nestjs/microservices';
import { RabbitMQPublisherService } from './rabbitmq/rabbitmq-publisher.service.js';

@Controller()
export class NotificationServiceController {
  constructor(
    private readonly notificationServiceService: NotificationServiceService,
    private readonly rabbitMQPublisher: RabbitMQPublisherService,
  ) {}

  @EventPattern('order.created')
  async handleOrderCreated(@Payload() data: any, @Ctx() context: any) {
    const channel = context.getChannelRef();
    const message = context.getMessage();
    const retryCount = message.properties.headers?.['x-retry-count'] ?? 0;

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
        console.log(`Duplicate event ignored: ${data.eventId}`);
        channel.ack(message);
        return;
      }

      console.log('Processing order.created:', data);

      // Placeholder for notification logic
      console.log('Order notification processed successfully');

      channel.ack(message);
    } catch (error) {
      console.error('Failed to process order.created:', error);

      if (retryCount < 2) {
        await this.rabbitMQPublisher.publishToRetry(
          message.content,
          retryCount + 1,
        );
        console.log(`Message sent to retry. Retry: ${retryCount + 1}`);
      } else {
        await this.rabbitMQPublisher.publishToDlq(message.content, retryCount);
        console.log('Message sent to DLQ');
      }

      channel.ack(message);
    }
  }

  @EventPattern('order.cancelled')
  @EventPattern('order.cancelled')
  async handleOrderCancelled(@Payload() data: any, @Ctx() context: any) {
    const channel = context.getChannelRef();
    const message = context.getMessage();
    const retryCount = message.properties.headers?.['x-retry-count'] ?? 0;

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
        console.log(`Duplicate event ignored: ${data.eventId}`);
        channel.ack(message);
        return;
      }

      console.log('Processing order.cancelled:', data);

      // Placeholder for notification logic
      console.log('Cancellation notification processed successfully');

      channel.ack(message);
    } catch (error) {
      console.error('Failed to process order.cancelled:', error);

      if (retryCount < 2) {
        await this.rabbitMQPublisher.publishToRetry(
          message.content,
          retryCount + 1,
        );
        console.log(`Message sent to retry. Retry: ${retryCount + 1}`);
      } else {
        await this.rabbitMQPublisher.publishToDlq(message.content, retryCount);
        console.log('Message sent to DLQ');
      }

      channel.ack(message);
    }
  }
}
