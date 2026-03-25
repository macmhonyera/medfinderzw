import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PharmaciesModule } from './pharmacies/pharmacies.module';
import { DrugsModule } from './drugs/drugs.module';
import { InventoryModule } from './inventory/inventory.module';
import { SearchModule } from './search/search.module';
import { ReservationsModule } from './reservations/reservations.module';
import { LocationModule } from './location/location.module';
import { HealthModule } from './health/health.module';
import { OcrModule } from './ocr/ocr.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [
    // Config — available globally via ConfigService
    ConfigModule.forRoot({ isGlobal: true }),

    // Rate limiting — 100 requests per 60 seconds per IP
    // Applied globally via the APP_GUARD provider below.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),

    PrismaModule,
    HealthModule,
    AuthModule,
    UsersModule,
    PharmaciesModule,
    DrugsModule,
    InventoryModule,
    SearchModule,
    ReservationsModule,
    LocationModule,
    OcrModule,
    IntegrationsModule,
    AiModule,
  ],
  providers: [
    // Apply rate-limiting to every route globally
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
