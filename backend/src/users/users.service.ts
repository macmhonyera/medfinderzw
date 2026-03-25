import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto, ChangePasswordDto } from './dto/update-profile.dto';
import { AddFavoriteDto } from './dto/add-favorite.dto';

const SAFE_SELECT = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  role: true,
  createdAt: true,
  lastLoginAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Profile ──────────────────────────────────────────────────────────────

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: SAFE_SELECT,
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(id: string, dto: UpdateProfileDto) {
    if (dto.phone) {
      const taken = await this.prisma.user.findFirst({
        where: { phone: dto.phone, id: { not: id } },
        select: { id: true },
      });
      if (taken) throw new ConflictException('Phone number is already in use');
    }

    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: SAFE_SELECT,
    });
  }

  async changePassword(id: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Current password is incorrect');

    const newHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash: newHash },
    });

    return { message: 'Password updated successfully' };
  }

  // ── Search history ────────────────────────────────────────────────────────

  async getSearchHistory(userId: string, limit = 20) {
    return this.prisma.searchHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 50),
      include: {
        branch: {
          select: { id: true, name: true, city: true, pharmacy: { select: { name: true } } },
        },
      },
    });
  }

  async deleteSearchHistory(userId: string, historyId: string) {
    const entry = await this.prisma.searchHistory.findFirst({
      where: { id: historyId, userId },
    });
    if (!entry) throw new NotFoundException('History entry not found');

    await this.prisma.searchHistory.delete({ where: { id: historyId } });
    return { message: 'History entry removed' };
  }

  async clearAllSearchHistory(userId: string) {
    const result = await this.prisma.searchHistory.deleteMany({ where: { userId } });
    return { deleted: result.count };
  }

  // ── Favourites ────────────────────────────────────────────────────────────

  async getFavorites(userId: string) {
    return this.prisma.favoritePharmacy.findMany({
      where: { userId },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
            address: true,
            city: true,
            phone: true,
            whatsapp: true,
            isOpen24h: true,
            openingTime: true,
            closingTime: true,
            isVerified: true,
            pharmacy: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addFavorite(userId: string, dto: AddFavoriteDto) {
    // Verify the branch exists
    const branch = await this.prisma.pharmacyBranch.findUnique({
      where: { id: dto.branchId, isActive: true },
      select: { id: true },
    });
    if (!branch) throw new NotFoundException('Branch not found');

    return this.prisma.favoritePharmacy.upsert({
      where: { userId_branchId: { userId, branchId: dto.branchId } },
      update: { notes: dto.notes },
      create: { userId, branchId: dto.branchId, notes: dto.notes },
    });
  }

  async removeFavorite(userId: string, branchId: string) {
    const fav = await this.prisma.favoritePharmacy.findUnique({
      where: { userId_branchId: { userId, branchId } },
    });
    if (!fav) throw new NotFoundException('Favourite not found');

    await this.prisma.favoritePharmacy.delete({
      where: { userId_branchId: { userId, branchId } },
    });
    return { message: 'Removed from favourites' };
  }
}
