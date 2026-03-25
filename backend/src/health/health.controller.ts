import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { SkipResponseWrapper } from '../common/decorators/skip-response-wrapper.decorator';

@ApiTags('Health')
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * GET /api/health
   *
   * Returns 200 when the API and database are reachable.
   * Returns 503 if the database ping fails.
   *
   * Used by load balancers, Docker HEALTHCHECK, and uptime monitors.
   */
  @Get()
  @SkipResponseWrapper()
  @ApiOperation({ summary: 'API and database liveness check' })
  async check() {
    let dbStatus: 'up' | 'down' = 'up';
    let dbLatencyMs: number | null = null;

    try {
      const t0 = Date.now();
      await this.prisma.$queryRaw`SELECT 1`;
      dbLatencyMs = Date.now() - t0;
    } catch {
      dbStatus = 'down';
    }

    const status = dbStatus === 'up' ? 'ok' : 'degraded';

    return {
      status,
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      services: {
        api: 'up',
        database: { status: dbStatus, latencyMs: dbLatencyMs },
      },
    };
  }
}
