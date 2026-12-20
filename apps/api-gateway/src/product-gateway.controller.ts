import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { ApiGatewayService } from './api-gateway.service.js';

@ApiTags('Products')
@Controller('products')
export class ProductGatewayController {
  constructor(private readonly apiGatewayService: ApiGatewayService) {}

  @Get()
  @ApiOperation({
    summary: 'Get all products',
    description: 'Get products with filtering, sorting and pagination.',
  })
  getProducts(@Query() query: Record<string, unknown>) {
    return this.apiGatewayService.getProducts(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a product by ID' })
  @ApiParam({ name: 'id', description: 'Product ID' })
  getProductById(@Param('id') id: string) {
    return this.apiGatewayService.getProductById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new product' })
  createProduct(@Body() data: Record<string, unknown>) {
    return this.apiGatewayService.createProduct(data);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a product' })
  @ApiParam({ name: 'id', description: 'Product ID' })
  updateProduct(
    @Param('id') id: string,
    @Body() data: Record<string, unknown>,
  ) {
    return this.apiGatewayService.updateProduct(id, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a product' })
  @ApiParam({ name: 'id', description: 'Product ID' })
  deleteProduct(@Param('id') id: string) {
    return this.apiGatewayService.deleteProduct(id);
  }
}
