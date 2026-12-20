import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from './prisma/prisma.service.js';

@Injectable()
export class NotificationServiceService {
  constructor(private readonly prisma: PrismaService) {}

  async markEventAsProcessed(
    eventId: string,
    eventType: string,
  ): Promise<boolean> {
    try {
      await this.prisma.processedEvent.create({
        data: {
          eventId,
          eventType,
        },
      });

      return true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return false;
      }

      throw error;
    }
  }
}
