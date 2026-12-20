import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';

import { ApiGatewayController } from './api-gateway.controller.js';
import { ProductGatewayController } from './product-gateway.controller.js';
import { ApiGatewayService } from './api-gateway.service.js';
import { OrdersGatewayController } from './api-gateway.controller.js';
import { InventoryGatewayController } from './api-gateway.controller.js';
import { PaymentGatewayController } from './api-gateway.controller.js';

@Module({
  imports: [
    HttpModule.register({
      timeout: 5000,
      maxRedirects: 5,
    }),
  ],
  controllers: [
    ApiGatewayController,
    ProductGatewayController,
    OrdersGatewayController,
    InventoryGatewayController,
    PaymentGatewayController,
  ],
  providers: [ApiGatewayService],
})
export class ApiGatewayModule {}
