import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload, Ctx, RmqContext } from '@nestjs/microservices';

import { InventoryServiceService } from '../inventory-service.service.js';
import { RabbitMQPublisherService } from '../rabbitmq/rabbitmq-publisher.service.js';

@Controller()
export class InventoryEventsController {
  private readonly logger = new Logger(InventoryEventsController.name);

  constructor(
    private readonly inventoryService: InventoryServiceService,
    private readonly rabbitMQPublisher: RabbitMQPublisherService,
  ) {}

  private async processEvent(
    data: any,
    context: unknown,
    eventName: string,
    operation: () => Promise<void>,
  ) {
    const rmqContext = context as RmqContext;
    const channel = rmqContext.getChannelRef();
    const message = rmqContext.getMessage();

    const retryCount = Number(
      message.properties.headers?.['x-retry-count'] ?? 0,
    );

    try {
      await operation();

      this.logger.log(`${eventName} processed successfully`);

      channel.ack(message);
    } catch (error) {
      this.logger.error(
        `Failed to process ${eventName}`,
        error instanceof Error ? error.stack : String(error),
      );

      try {
        if (retryCount < 2) {
          await this.rabbitMQPublisher.publishToRetry(
            message.content,
            retryCount + 1,
          );

          this.logger.warn(
            `${eventName} sent to retry. Attempt: ${retryCount + 1}`,
          );
        } else {
          await this.rabbitMQPublisher.publishToDlq(
            message.content,
            retryCount,
          );

          this.logger.warn(`${eventName} sent to DLQ`);
        }

        channel.ack(message);
      } catch (publishError) {
        this.logger.error(
          'Failed to publish retry/DLQ message',
          publishError instanceof Error
            ? publishError.stack
            : String(publishError),
        );

        // Requeue original message if publishing failed
        channel.nack(message, false, true);
      }
    }
  }

  @EventPattern('order.created')
  async handleOrderCreated(@Payload() data: any, @Ctx() context: unknown) {
    await this.processEvent(data, context, 'order.created', async () => {
      for (const item of data.items) {
        await this.inventoryService.reserveInventory({
          orderId: data.orderId,
          productId: item.productId,
          quantity: item.quantity,
        });
      }

      this.logger.log(`Inventory reserved for order: ${data.orderId}`);
    });
  }

  @EventPattern('order.cancelled')
  async handleOrderCancelled(@Payload() data: any, @Ctx() context: unknown) {
    await this.processEvent(data, context, 'order.cancelled', async () => {
      for (const item of data.items) {
        await this.inventoryService.releaseInventory({
          orderId: data.orderId,
          productId: item.productId,
        });
      }

      this.logger.log(`Inventory released for order: ${data.orderId}`);
    });
  }

  @EventPattern('payment.succeeded')
  async handlePaymentSucceeded(@Payload() data: any, @Ctx() context: unknown) {
    await this.processEvent(data, context, 'payment.succeeded', async () => {
      for (const item of data.items) {
        await this.inventoryService.confirmInventory({
          orderId: data.orderId,
          productId: item.productId,
        });
      }

      this.logger.log(`Inventory confirmed for order: ${data.orderId}`);
    });
  }
}
