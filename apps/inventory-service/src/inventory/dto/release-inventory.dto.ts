import { IsUUID } from 'class-validator';

export class ReleaseInventoryDto {
  @IsUUID()
  orderId: string;

  @IsUUID()
  productId: string;
}
