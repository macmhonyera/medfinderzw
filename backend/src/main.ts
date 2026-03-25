import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { ValidationPipe, Logger, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: false }),
  );

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT', 3000);
  const nodeEnv = config.get<string>('NODE_ENV', 'development');
  const isProd = nodeEnv === 'production';

  // ── Global prefix & versioning ──────────────────────────────────────────────
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  // ── CORS ────────────────────────────────────────────────────────────────────
  app.enableCors({
    origin: isProd ? config.get<string>('ALLOWED_ORIGINS', '').split(',') : '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // ── Global validation pipe ──────────────────────────────────────────────────
  // Strips unknown fields, transforms types, returns clear field-level errors.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      stopAtFirstError: false,
    }),
  );

  // ── Global exception filter ─────────────────────────────────────────────────
  // Handles NestJS HTTP exceptions and Prisma database errors uniformly.
  app.useGlobalFilters(new GlobalExceptionFilter());

  // ── Global interceptors ─────────────────────────────────────────────────────
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new ResponseInterceptor(),
  );

  // ── Swagger (development & staging only) ────────────────────────────────────
  if (!isProd) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('MedFinderZW API')
      .setDescription(
        'Pharmacy and medicine finder for Zimbabwe.\n\n' +
        '**Auth:** Register → Login → copy the `token` from the response → click "Authorize" → paste `Bearer <token>`.',
      )
      .setVersion('1.0')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        'jwt',
      )
      .addTag('Health', 'API liveness check')
      .addTag('Auth', 'Registration and login')
      .addTag('Users', 'Profile, search history, favourites')
      .addTag('Pharmacies', 'Pharmacy and branch management')
      .addTag('Drugs', 'Drug catalogue and alias management')
      .addTag('Inventory', 'Branch stock management')
      .addTag('Search', 'Geo-aware medicine search')
      .addTag('Reservations', 'Reservation lifecycle')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
  }

  await app.listen(port, '0.0.0.0');

  const logger = new Logger('Bootstrap');
  logger.log(`🚀  MedFinderZW API  →  http://localhost:${port}/api/v1`);
  if (!isProd) {
    logger.log(`📖  Swagger docs     →  http://localhost:${port}/api/docs`);
  }
}

bootstrap();
