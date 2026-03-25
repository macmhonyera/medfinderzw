import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { PharmacyOnboardDto } from './dto/pharmacy-onboard.dto';

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  role: true,
  createdAt: true,
} as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true },
    });
    if (existing) throw new ConflictException('Email is already registered');

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        passwordHash,
        role: dto.role ?? 'PATIENT',
      },
      select: SAFE_USER_SELECT,
    });

    return { user, token: this.sign(user.id, user.email, user.role) };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const { passwordHash, ...safeUser } = user;
    return { user: safeUser, token: this.sign(user.id, user.email, user.role) };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_USER_SELECT,
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  /**
   * Self-service pharmacy registration.
   * Creates: User (PHARMACIST) + Pharmacy (isApproved:false) + Branch (isActive:false) + PharmacyStaff.
   * Admin must approve before the pharmacy appears on the platform.
   */
  async onboardPharmacy(dto: PharmacyOnboardDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.user.email }, select: { id: true } });
    if (existing) throw new ConflictException('Email is already registered');

    const passwordHash = await bcrypt.hash(dto.user.password, 10);

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email:     dto.user.email,
          firstName: dto.user.firstName,
          lastName:  dto.user.lastName,
          phone:     dto.user.phone,
          passwordHash,
          role: 'PHARMACIST',
        },
        select: SAFE_USER_SELECT,
      });

      const pharmacy = await tx.pharmacy.create({
        data: {
          name:             dto.pharmacy.name,
          legalName:        dto.pharmacy.legalName,
          description:      dto.pharmacy.description,
          registrationNote: dto.pharmacy.registrationNote,
          isApproved: false,
          isActive:   false,
        },
      });

      await tx.pharmacyBranch.create({
        data: {
          pharmacyId:  pharmacy.id,
          name:        dto.pharmacy.name,
          address:     dto.pharmacy.address,
          suburb:      dto.pharmacy.suburb,
          city:        dto.pharmacy.city,
          latitude:    dto.pharmacy.latitude,
          longitude:   dto.pharmacy.longitude,
          phone:       dto.pharmacy.phone,
          whatsapp:    dto.pharmacy.whatsapp,
          email:       dto.pharmacy.email,
          openingTime: '08:00',
          closingTime: '17:00',
          isActive:    false, // inactive until approved
        },
      });

      await tx.pharmacyStaff.create({
        data: { userId: user.id, pharmacyId: pharmacy.id, isOwner: true },
      });

      return {
        message: 'Application submitted. You will be notified once your pharmacy is approved.',
        user,
        pharmacyId: pharmacy.id,
      };
    });
  }

  private sign(userId: string, email: string, role: string): string {
    return this.jwt.sign({ sub: userId, email, role });
  }
}
