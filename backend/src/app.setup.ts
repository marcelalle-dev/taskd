import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ApiExceptionFilter, validationExceptionFactory } from './common/api-exception.filter';

// Réglages communs à l'API réelle (main.ts) et aux tests : même préfixe, même
// validation, mêmes erreurs. Un test passe donc par exactement le même chemin.
export function configureApp(app: INestApplication) {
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
  return app;
}
