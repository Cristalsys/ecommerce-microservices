import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';

import { ProductServiceModule } from './product-service.module.js';

async function bootstrap() {
  const app = await NestFactory.create(ProductServiceModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(process.env.PORT ?? 3004);
}

await bootstrap();
