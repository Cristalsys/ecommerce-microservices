import {
  Injectable,
  NotFoundException,
  ConflictException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service.js';
import { CreateOrderDto } from './orders/dto/create-order.dto.js';
import { UpdateOrderDto } from './orders/dto/update-order.dto.js';

import { ClientProxy } from '@nestjs/microservices';

import { randomUUID } from 'node:crypto';

@Injectable()
export class OrderServiceService {
  constructor(
    private readonly prisma: PrismaService,

    @Inject('NOTIFICATION_SERVICE')
    private readonly notificationClient: ClientProxy,

    @Inject('INVENTORY_SERVICE')
    private readonly inventoryClient: ClientProxy,
  ) {}

  getHello(): string {
    return 'Order Service is running!';
  }

  async confirmOrderAfterPayment(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status === 'CONFIRMED') {
      return order;
    }

    if (order.status !== 'PENDING') {
      throw new ConflictException(
        'Order cannot be confirmed in its current status',
      );
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'CONFIRMED',
      },
      include: {
        items: true,
      },
    });
  }

  async createOrder(dto: CreateOrderDto) {
    const order = await this.prisma.order.create({
      data: {
        userId: dto.userId,
        total: 0,
        items: {
          create: dto.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: 0,
          })),
        },
      },
      include: {
        items: true,
      },
    });

    // Создаём одно событие
    const event = {
      eventId: randomUUID(),
      orderId: order.id,
      userId: order.userId,
      total: order.total,
      status: order.status,
      items: order.items,
    };

    // Временно отправляем одно и то же событие дважды
    this.notificationClient.emit('order.created', event);
    this.inventoryClient.emit('order.created', event);

    return order;
  }

  async getOrders() {
    return this.prisma.order.findMany({
      include: {
        items: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getOrderById(id: string) {
    const order = await this.prisma.order.findUnique({
      where: {
        id,
      },
      include: {
        items: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async deleteOrder(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    await this.prisma.order.delete({
      where: { id },
    });

    return {
      message: 'Order deleted successfully',
    };
  }

  async updateOrder(id: string, dto: UpdateOrderDto) {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const updatedOrder = await this.prisma.order.update({
      where: { id },
      data: {
        status: dto.status,
      },
      include: {
        items: true,
      },
    });

    if (dto.status === 'CANCELLED' && order.status !== 'CANCELLED') {
      const event = {
        eventId: randomUUID(),
        orderId: updatedOrder.id,
        userId: updatedOrder.userId,
        status: updatedOrder.status,
        items: updatedOrder.items,
      };

      this.notificationClient.emit('order.cancelled', event);

      this.inventoryClient.emit('order.cancelled', event);
    }

    return updatedOrder;
  }
}
