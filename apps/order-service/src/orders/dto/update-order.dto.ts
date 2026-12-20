import { IsEnum } from 'class-validator';
import { OrderStatus } from '../../../../../generated/prisma/client.js';

export class UpdateOrderDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;
}
