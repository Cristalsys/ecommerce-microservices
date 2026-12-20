import { IsUUID } from 'class-validator';

export class ConfirmInventoryDto {
  @IsUUID()
  orderId: string;

  @IsUUID()
  productId: string;
}
