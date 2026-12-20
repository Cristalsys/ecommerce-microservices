import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from './prisma/prisma.service.js';
import { CreateInventoryDto } from './inventory/dto/create-inventory.dto.js';
import { UpdateInventoryDto } from './inventory/dto/update-inventory.dto.js';

import { ReserveInventoryDto } from './inventory/dto/reserve-inventory.dto.js';

import { ReleaseInventoryDto } from './inventory/dto/release-inventory.dto.js';

import { ConfirmInventoryDto } from './inventory/dto/confirm-inventory.dto.js';

@Injectable()
export class InventoryServiceService {
  constructor(private readonly prisma: PrismaService) {}

  private async retryTransaction<T>(
    operation: () => Promise<T>,
    maxRetries = 3,
  ): Promise<T> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        const isSerializationError =
          error instanceof Error && 'code' in error && error.code === 'P2034';

        if (!isSerializationError || attempt === maxRetries) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, 50 * attempt));
      }
    }

    throw new Error('Transaction retry limit exceeded');
  }

  async createInventory(dto: CreateInventoryDto) {
    const existingInventory = await this.prisma.inventory.findUnique({
      where: {
        productId: dto.productId,
      },
    });

    if (existingInventory) {
      throw new ConflictException('Inventory for this product already exists');
    }

    return this.prisma.inventory.create({
      data: {
        productId: dto.productId,
        availableQuantity: dto.availableQuantity,
      },
    });
  }

  async getInventories() {
    return this.prisma.inventory.findMany();
  }

  async getInventoryByProductId(productId: string) {
    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    return inventory;
  }

  async updateInventory(productId: string, dto: UpdateInventoryDto) {
    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    return this.prisma.inventory.update({
      where: {
        productId,
      },
      data: dto,
    });
  }

  async deleteInventory(productId: string) {
    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    await this.prisma.inventory.delete({
      where: {
        productId,
      },
    });

    return {
      message: 'Inventory deleted successfully',
    };
  }

  async reserveInventory(dto: ReserveInventoryDto) {
    return this.retryTransaction(() =>
      this.prisma.$transaction(
        async (tx) => {
          const existingReservation = await tx.inventoryReservation.findUnique({
            where: {
              orderId_productId: {
                orderId: dto.orderId,
                productId: dto.productId,
              },
            },
          });

          if (existingReservation) {
            if (
              existingReservation.status === 'RESERVED' &&
              existingReservation.quantity === dto.quantity
            ) {
              return existingReservation;
            }

            throw new ConflictException(
              'An incompatible reservation already exists for this order',
            );
          }

          const inventory = await tx.inventory.updateMany({
            where: {
              productId: dto.productId,
              availableQuantity: {
                gte: dto.quantity,
              },
            },
            data: {
              availableQuantity: {
                decrement: dto.quantity,
              },
              reservedQuantity: {
                increment: dto.quantity,
              },
            },
          });

          if (inventory.count === 0) {
            throw new ConflictException('Insufficient inventory quantity');
          }

          return tx.inventoryReservation.create({
            data: {
              orderId: dto.orderId,
              productId: dto.productId,
              quantity: dto.quantity,
            },
          });
        },
        {
          isolationLevel: 'Serializable',
        },
      ),
    );
  }

  async releaseInventory(dto: ReleaseInventoryDto) {
    return this.retryTransaction(() =>
      this.prisma.$transaction(
        async (tx) => {
          const reservation = await tx.inventoryReservation.findUnique({
            where: {
              orderId_productId: {
                orderId: dto.orderId,
                productId: dto.productId,
              },
            },
          });

          if (!reservation) {
            throw new NotFoundException('Reservation not found');
          }

          if (reservation.status === 'RELEASED') {
            return reservation;
          }

          if (reservation.status !== 'RESERVED') {
            throw new ConflictException(
              'Only reserved inventory can be released',
            );
          }

          await tx.inventory.update({
            where: {
              productId: dto.productId,
            },
            data: {
              availableQuantity: {
                increment: reservation.quantity,
              },
              reservedQuantity: {
                decrement: reservation.quantity,
              },
            },
          });

          return tx.inventoryReservation.update({
            where: {
              id: reservation.id,
            },
            data: {
              status: 'RELEASED',
            },
          });
        },
        {
          isolationLevel: 'Serializable',
        },
      ),
    );
  }

  async confirmInventory(dto: ConfirmInventoryDto) {
    return this.retryTransaction(() =>
      this.prisma.$transaction(
        async (tx) => {
          const reservation = await tx.inventoryReservation.findUnique({
            where: {
              orderId_productId: {
                orderId: dto.orderId,
                productId: dto.productId,
              },
            },
          });

          if (!reservation) {
            throw new NotFoundException('Reservation not found');
          }

          if (reservation.status === 'CONFIRMED') {
            return reservation;
          }

          if (reservation.status !== 'RESERVED') {
            throw new ConflictException(
              'Only reserved inventory can be confirmed',
            );
          }

          await tx.inventory.update({
            where: {
              productId: dto.productId,
            },
            data: {
              reservedQuantity: {
                decrement: reservation.quantity,
              },
            },
          });

          return tx.inventoryReservation.update({
            where: {
              id: reservation.id,
            },
            data: {
              status: 'CONFIRMED',
            },
          });
        },
        {
          isolationLevel: 'Serializable',
        },
      ),
    );
  }
}
