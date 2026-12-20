import { Controller, Post, Body, Param } from '@nestjs/common';
import { PaymentServiceService } from './payment-service.service.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

@Controller('payments')
export class PaymentServiceController {
  constructor(private readonly paymentServiceService: PaymentServiceService) {}

  @Post()
  createPayment(@Body() dto: CreatePaymentDto) {
    return this.paymentServiceService.createPayment(dto);
  }

  @Post(':id/succeed')
  succeedPayment(@Param('id') paymentId: string) {
    return this.paymentServiceService.succeedPayment(paymentId);
  }

  @Post(':id/fail')
  failPayment(@Param('id') paymentId: string) {
    return this.paymentServiceService.failPayment(paymentId);
  }
}
