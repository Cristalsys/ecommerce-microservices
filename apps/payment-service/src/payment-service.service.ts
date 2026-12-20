import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

import { Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

import { NotFoundException, BadRequestException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { firstValueFrom } from 'rxjs';
import { Prisma } from '../../../generated/prisma/client.js';

@Injectable()
export class PaymentServiceService {
  constructor(
    private readonly prisma: PrismaService,

    @Inject('INVENTORY_SERVICE')
    private readonly inventoryClient: ClientProxy,

    @Inject('ORDER_SERVICE')
    private readonly orderClient: ClientProxy,
  ) {}

  async createPayment(dto: CreatePaymentDto) {
    const existingPayment = await this.prisma.payment.findUnique({
      where: {
        orderId: dto.orderId,
      },
    });

    if (existingPayment) {
      throw new ConflictException('Payment already exists for this order');
    }

    try {
      return await this.prisma.payment.create({
        data: {
          orderId: dto.orderId,
          userId: dto.userId,
          amount: dto.amount,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Payment already exists for this order');
      }

      throw error;
    }
  }

  async succeedPayment(paymentId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status !== 'PENDING') {
      throw new BadRequestException('Payment is not pending');
    }

    const order = await firstValueFrom(
      this.orderClient.send<{
        id: string;
        items: {
          productId: string;
          quantity: number;
        }[];
      }>('order.get', {
        orderId: payment.orderId,
      }),
    );

    const transactionId = randomUUID();

    await firstValueFrom(
      this.orderClient.send('order.confirm', {
        orderId: payment.orderId,
      }),
    );

    const paymentUpdate = await this.prisma.payment.updateMany({
      where: {
        id: paymentId,
        status: 'PENDING',
      },
      data: {
        status: 'SUCCEEDED',
        transactionId,
      },
    });

    if (paymentUpdate.count === 0) {
      throw new ConflictException('Payment is no longer pending');
    }

    const updatedPayment = await this.prisma.payment.findUniqueOrThrow({
      where: { id: paymentId },
    });

    await firstValueFrom(
      this.inventoryClient.emit('payment.succeeded', {
        eventId: randomUUID(),
        paymentId: updatedPayment.id,
        orderId: updatedPayment.orderId,
        transactionId,
        items: order.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      }),
    );

    return updatedPayment;
  }

  async failPayment(paymentId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status !== 'PENDING') {
      throw new BadRequestException('Payment is not pending');
    }

    const paymentUpdate = await this.prisma.payment.updateMany({
      where: {
        id: paymentId,
        status: 'PENDING',
      },
      data: {
        status: 'FAILED',
        failureReason: 'Payment was declined',
      },
    });

    if (paymentUpdate.count === 0) {
      throw new ConflictException('Payment is no longer pending');
    }

    return this.prisma.payment.findUniqueOrThrow({
      where: { id: paymentId },
    });
  }
}
