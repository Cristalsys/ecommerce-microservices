import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Patch,
  Delete,
  Param,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ApiGatewayService } from './api-gateway.service.js';

@ApiTags('Authentication')
@Controller('auth')
export class ApiGatewayController {
  constructor(private readonly apiGatewayService: ApiGatewayService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  register(@Body() data: Record<string, unknown>) {
    return this.apiGatewayService.register(data);
  }

  @Post('login')
  @ApiOperation({ summary: 'Authenticate a user' })
  login(@Body() data: Record<string, unknown>) {
    return this.apiGatewayService.login(data);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh authentication tokens' })
  refresh(@Body() data: Record<string, unknown>) {
    return this.apiGatewayService.refresh(data);
  }

  @Post('logout')
  @ApiOperation({ summary: 'Log out a user' })
  logout(@Body() data: Record<string, unknown>) {
    return this.apiGatewayService.logout(data);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get the current authenticated user' })
  @ApiBearerAuth()
  getMe(@Headers('authorization') authorization: string) {
    return this.apiGatewayService.getMe(authorization);
  }
}

@ApiTags('Orders')
@Controller('orders')
export class OrdersGatewayController {
  constructor(private readonly apiGatewayService: ApiGatewayService) {}

  @Get()
  @ApiOperation({ summary: 'Get all orders' })
  getOrders() {
    return this.apiGatewayService.getOrders();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an order by ID' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  getOrderById(@Param('id') id: string) {
    return this.apiGatewayService.getOrderById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new order' })
  createOrder(@Body() data: Record<string, unknown>) {
    return this.apiGatewayService.createOrder(data);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an order' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  updateOrder(@Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.apiGatewayService.updateOrder(id, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an order' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  deleteOrder(@Param('id') id: string) {
    return this.apiGatewayService.deleteOrder(id);
  }
}

@ApiTags('Inventory')
@Controller('inventory')
export class InventoryGatewayController {
  constructor(private readonly apiGatewayService: ApiGatewayService) {}

  @Get()
  @ApiOperation({ summary: 'Get all inventory records' })
  getInventory() {
    return this.apiGatewayService.getInventory();
  }

  @Get(':productId')
  @ApiOperation({ summary: 'Get inventory by product ID' })
  @ApiParam({ name: 'productId', description: 'Product ID' })
  getInventoryByProductId(@Param('productId') productId: string) {
    return this.apiGatewayService.getInventoryByProductId(productId);
  }

  @Post()
  @ApiOperation({ summary: 'Create an inventory record' })
  createInventory(@Body() data: Record<string, unknown>) {
    return this.apiGatewayService.createInventory(data);
  }

  @Patch(':productId')
  @ApiOperation({ summary: 'Update inventory' })
  @ApiParam({ name: 'productId', description: 'Product ID' })
  updateInventory(
    @Param('productId') productId: string,
    @Body() data: Record<string, unknown>,
  ) {
    return this.apiGatewayService.updateInventory(productId, data);
  }

  @Delete(':productId')
  @ApiOperation({ summary: 'Delete an inventory record' })
  @ApiParam({ name: 'productId', description: 'Product ID' })
  deleteInventory(@Param('productId') productId: string) {
    return this.apiGatewayService.deleteInventory(productId);
  }
}

@ApiTags('Payments')
@Controller('payments')
export class PaymentGatewayController {
  constructor(private readonly apiGatewayService: ApiGatewayService) {}

  @Post()
  @ApiOperation({ summary: 'Create a payment' })
  createPayment(@Body() data: Record<string, unknown>) {
    return this.apiGatewayService.createPayment(data);
  }

  @Post(':id/succeed')
  @ApiOperation({ summary: 'Mark a payment as successful' })
  @ApiParam({ name: 'id', description: 'Payment ID' })
  succeedPayment(@Param('id') id: string) {
    return this.apiGatewayService.succeedPayment(id);
  }

  @Post(':id/fail')
  @ApiOperation({ summary: 'Mark a payment as failed' })
  @ApiParam({ name: 'id', description: 'Payment ID' })
  failPayment(@Param('id') id: string) {
    return this.apiGatewayService.failPayment(id);
  }
}
