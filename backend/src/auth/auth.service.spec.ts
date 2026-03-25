import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';

// ─── Shared fixtures ──────────────────────────────────────────────────────────

const HASHED_PASSWORD = bcrypt.hashSync('CorrectPass1!', 10);

const MOCK_DB_USER = {
  id:           'user-test-001',
  email:        'test@example.com',
  firstName:    'Test',
  lastName:     'User',
  phone:        null,
  role:         'PATIENT' as const,
  isActive:     true,
  passwordHash: HASHED_PASSWORD,
  createdAt:    new Date('2025-01-01'),
  lastLoginAt:  null,
  updatedAt:    new Date('2025-01-01'),
};

// Safe view (no passwordHash) returned by create
const MOCK_SAFE_USER = (({ passwordHash: _, ...rest }) => rest)(MOCK_DB_USER);

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('AuthService', () => {
  let service: AuthService;
  let prisma: { user: Record<string, jest.Mock> };
  let jwt: { sign: jest.Mock };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create:     jest.fn(),
        update:     jest.fn(),
      },
    };

    jwt = { sign: jest.fn().mockReturnValue('signed-jwt-token') };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService,    useValue: jwt   },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  // ── register ────────────────────────────────────────────────────────────────

  describe('register', () => {
    it('creates a new user and returns token + user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue(MOCK_SAFE_USER);

      const result = await service.register({
        email:     'test@example.com',
        password:  'CorrectPass1!',
        firstName: 'Test',
        lastName:  'User',
      });

      expect(result.token).toBe('signed-jwt-token');
      expect(result.user.email).toBe('test@example.com');
      expect(prisma.user.create).toHaveBeenCalledTimes(1);
    });

    it('stores a bcrypt hash, not the plain-text password', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue(MOCK_SAFE_USER);

      await service.register({
        email: 'new@example.com', password: 'Secret99!',
        firstName: 'A', lastName: 'B',
      });

      const createArgs = prisma.user.create.mock.calls[0][0].data;
      expect(createArgs.passwordHash).toBeDefined();
      expect(createArgs.passwordHash).not.toBe('Secret99!');
      expect(createArgs.passwordHash.startsWith('$2b$')).toBe(true);
    });

    it('throws ConflictException when email is already taken', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'existing' });

      await expect(
        service.register({
          email: 'taken@example.com', password: 'Pw1!',
          firstName: 'A', lastName: 'B',
        }),
      ).rejects.toThrow(ConflictException);

      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  // ── login ────────────────────────────────────────────────────────────────────

  describe('login', () => {
    it('returns token + user for valid credentials', async () => {
      prisma.user.findUnique.mockResolvedValue(MOCK_DB_USER);
      prisma.user.update.mockResolvedValue(MOCK_DB_USER);

      const result = await service.login({
        email:    'test@example.com',
        password: 'CorrectPass1!',
      });

      expect(result.token).toBe('signed-jwt-token');
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('updates lastLoginAt on successful login', async () => {
      prisma.user.findUnique.mockResolvedValue(MOCK_DB_USER);
      prisma.user.update.mockResolvedValue(MOCK_DB_USER);

      await service.login({ email: 'test@example.com', password: 'CorrectPass1!' });

      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ lastLoginAt: expect.any(Date) }),
        }),
      );
    });

    it('throws UnauthorizedException for wrong password', async () => {
      prisma.user.findUnique.mockResolvedValue(MOCK_DB_USER);

      await expect(
        service.login({ email: 'test@example.com', password: 'WrongPass!' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException when user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ email: 'nobody@example.com', password: 'any' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for inactive accounts', async () => {
      prisma.user.findUnique.mockResolvedValue({ ...MOCK_DB_USER, isActive: false });

      await expect(
        service.login({ email: 'test@example.com', password: 'CorrectPass1!' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  // ── me ───────────────────────────────────────────────────────────────────────

  describe('me', () => {
    it('returns the user by id', async () => {
      prisma.user.findUnique.mockResolvedValue(MOCK_SAFE_USER);

      const result = await service.me('user-test-001');
      expect(result.id).toBe('user-test-001');
    });

    it('throws NotFoundException for unknown user id', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.me('nonexistent-id')).rejects.toThrow(NotFoundException);
    });
  });
});
