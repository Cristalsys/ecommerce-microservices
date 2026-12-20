import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Patch,
} from '@nestjs/common';
import { OrderServiceService } from './order-service.service.js';
import { CreateOrderDto } from './orders/dto/create-order.dto.js';
import { UpdateOrderDto } from './orders/dto/update-order.dto.js';

import { MessagePattern, Payload } from '@nestjs/microservices';

@Controller('orders')
export class OrderServiceController {
  constructor(private readonly orderServiceService: OrderServiceService) {}

  @Get()
  getOrders() {
    return this.orderServiceService.getOrders();
  }

  @Post()
  createOrder(@Body() dto: CreateOrderDto) {
    return this.orderServiceService.createOrder(dto);
  }

  @Get(':id')
  getOrderById(@Param('id') id: string) {
    return this.orderServiceService.getOrderById(id);
  }

  @Delete(':id')
  deleteOrder(@Param('id') id: string) {
    return this.orderServiceService.deleteOrder(id);
  }

  @Patch(':id')
  updateOrder(@Param('id') id: string, @Body() dto: UpdateOrderDto) {
    return this.orderServiceService.updateOrder(id, dto);
  }

  @MessagePattern('order.get')
  async handleGetOrder(@Payload() data: { orderId: string }) {
    return this.orderServiceService.getOrderById(data.orderId);
  }

  @MessagePattern('order.confirm')
  async handleConfirmOrder(@Payload() data: { orderId: string }) {
    return this.orderServiceService.confirmOrderAfterPayment(data.orderId);
  }
}
