/**
 * MedFinderZW — End-to-End Tests
 *
 * These tests run against a REAL database. They require:
 *   1. DATABASE_URL set in .env or environment
 *   2. `npx prisma migrate dev` has been run
 *   3. `npm run db:seed` has been run (for drug/inventory data)
 *
 * Run: npm run test:e2e
 */

import { Test, TestingModule } from '@nestjs/testing';
import {
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { GlobalExceptionFilter } from '../src/common/filters/global-exception.filter';
import { ResponseInterceptor } from '../src/common/interceptors/response.interceptor';

// ─── Setup ────────────────────────────────────────────────────────────────────

let app: NestFastifyApplication;
let authToken: string;

const E2E_USER = {
  email:     `e2e-${Date.now()}@test.medfinderzw.com`,
  password:  'E2eTest123!',
  firstName: 'E2E',
  lastName:  'Tester',
};

beforeAll(async () => {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = moduleFixture.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter(),
  );

  app.setGlobalPrefix('api');
  app.enableVersioning({ type: 'URI' as any, defaultVersion: '1' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());

  await app.init();
  await app.getHttpAdapter().getInstance().ready();
});

afterAll(async () => {
  await app.close();
});

// ─── Health ───────────────────────────────────────────────────────────────────

describe('GET /api/health', () => {
  it('returns 200 OK with status "ok"', async () => {
    // Health endpoint uses VERSION_NEUTRAL — lives at /api/health, not /api/v1/health
    const res = await request(app.getHttpServer())
      .get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.services.database.status).toBe('up');
  });
});

// ─── Auth flow ────────────────────────────────────────────────────────────────

describe('Auth', () => {
  describe('POST /api/v1/auth/register', () => {
    it('creates a new patient account', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(E2E_USER);

      expect(res.status).toBe(201);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.email).toBe(E2E_USER.email);
      expect(res.body.data.user).not.toHaveProperty('passwordHash');

      authToken = res.body.data.token;
    });

    it('rejects duplicate email with 409', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send(E2E_USER);

      expect(res.status).toBe(409);
    });

    it('rejects missing fields with 400', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: 'incomplete@test.com' });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('returns token for valid credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: E2E_USER.email, password: E2E_USER.password });

      expect(res.status).toBe(200);
      expect(res.body.data.token).toBeDefined();
    });

    it('returns 401 for wrong password', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: E2E_USER.email, password: 'WrongPassword999!' });

      expect(res.status).toBe(401);
    });

    it('returns 401 for unknown email', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@test.com', password: 'any' });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('returns the authenticated user', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe(E2E_USER.email);
    });

    it('returns 401 without token', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/auth/me');

      expect(res.status).toBe(401);
    });
  });
});

// ─── Drugs catalogue ─────────────────────────────────────────────────────────

describe('Drugs', () => {
  describe('GET /api/v1/drugs', () => {
    it('returns a list of drugs (public endpoint)', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/drugs');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data.items)).toBe(true);
    });

    it('filters by query string', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/drugs?q=Paracetamol');

      expect(res.status).toBe(200);
      const items: any[] = res.body.data.items;
      if (items.length > 0) {
        expect(items[0].name.toLowerCase()).toContain('paracetamol');
      }
    });
  });
});

// ─── Search ───────────────────────────────────────────────────────────────────

describe('Search', () => {
  describe('GET /api/v1/search', () => {
    it('returns results for a drug near Harare CBD', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/search')
        .query({
          query: 'Paracetamol',
          lat:   '-17.8292',
          lng:   '31.0522',
          radius: '10',
        });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data.results)).toBe(true);
    });

    it('returns 400 when lat/lng are missing', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/search')
        .query({ query: 'Paracetamol' });

      expect(res.status).toBe(400);
    });
  });
});

// ─── Reservations ────────────────────────────────────────────────────────────

describe('Reservations', () => {
  describe('GET /api/v1/reservations/my', () => {
    it('returns empty list for new user', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/reservations/my')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('returns 401 without auth', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/reservations/my');

      expect(res.status).toBe(401);
    });
  });
});
