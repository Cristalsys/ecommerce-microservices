import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';

import { InventoryServiceService } from './inventory-service.service.js';
import { CreateInventoryDto } from './inventory/dto/create-inventory.dto.js';
import { UpdateInventoryDto } from './inventory/dto/update-inventory.dto.js';
import { ReserveInventoryDto } from './inventory/dto/reserve-inventory.dto.js';
import { ReleaseInventoryDto } from './inventory/dto/release-inventory.dto.js';

import { ConfirmInventoryDto } from './inventory/dto/confirm-inventory.dto.js';

@Controller('inventory')
export class InventoryServiceController {
  constructor(private readonly inventoryService: InventoryServiceService) {}

  @Post()
  createInventory(@Body() dto: CreateInventoryDto) {
    return this.inventoryService.createInventory(dto);
  }

  @Get()
  getInventories() {
    return this.inventoryService.getInventories();
  }

  @Get(':productId')
  getInventoryByProductId(@Param('productId') productId: string) {
    return this.inventoryService.getInventoryByProductId(productId);
  }

  @Patch(':productId')
  updateInventory(
    @Param('productId') productId: string,
    @Body() dto: UpdateInventoryDto,
  ) {
    return this.inventoryService.updateInventory(productId, dto);
  }

  @Delete(':productId')
  deleteInventory(@Param('productId') productId: string) {
    return this.inventoryService.deleteInventory(productId);
  }

  @Post('reserve')
  reserveInventory(@Body() dto: ReserveInventoryDto) {
    return this.inventoryService.reserveInventory(dto);
  }

  @Post('release')
  releaseInventory(@Body() dto: ReleaseInventoryDto) {
    return this.inventoryService.releaseInventory(dto);
  }

  @Post('confirm')
  confirmInventory(@Body() dto: ConfirmInventoryDto) {
    return this.inventoryService.confirmInventory(dto);
  }
}
