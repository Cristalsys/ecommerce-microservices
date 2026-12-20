import { IsInt, IsUUID, Min } from 'class-validator';

export class ReserveInventoryDto {
  @IsUUID()
  productId: string;

  @IsInt()
  @Min(1)
  quantity: number;

  @IsUUID()
  orderId: string;
}
