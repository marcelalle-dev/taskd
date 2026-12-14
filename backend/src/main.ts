import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ApiExceptionFilter, validationExceptionFactory } from './common/api-exception.filter';
import { AppModule, ObserveInstrument } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.setGlobalPrefix('api/v1');

  // Le frontend passe par le proxy de Next.js (même origine) : CORS est inutile.
  // Pour un appel direct depuis le navigateur, lister les origines dans CORS_ORIGIN.
  const origins = (process.env.CORS_ORIGIN ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  if (origins.length) app.enableCors({ origin: origins, credentials: true });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory, // 422 { error: { code, details } }
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());

  await app.listen(process.env.PORT ?? 8080);
}
void bootstrap();
