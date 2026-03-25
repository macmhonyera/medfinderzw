import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePharmacyDto } from './dto/create-pharmacy.dto';
import { CreateBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';
import { UpdatePharmacyDto } from './dto/update-pharmacy.dto';
import { AddStaffDto } from './dto/add-staff.dto';
import { PaginationDto, paginate } from '../common/dto/pagination.dto';

@Injectable()
export class PharmaciesService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Pharmacy (parent entity) ─────────────────────────────────────────────

  /**
   * Creates a Pharmacy and its first branch in a single transaction.
   * Every real-world pharmacy has at least one physical location.
   */
  async createWithFirstBranch(
    pharmacyDto: CreatePharmacyDto,
    branchDto: CreateBranchDto,
    ownerId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const pharmacy = await tx.pharmacy.create({
        data: { ...pharmacyDto },
      });

      const branch = await tx.pharmacyBranch.create({
        data: { ...branchDto, pharmacyId: pharmacy.id },
      });

      // Owner gets pharmacy-wide access (branchId: null)
      await tx.pharmacyStaff.create({
        data: { userId: ownerId, pharmacyId: pharmacy.id, branchId: null, isOwner: true },
      });

      return { ...pharmacy, branches: [branch] };
    });
  }

  async findAllPharmacies(
    city?: string,
    pagination: PaginationDto = new PaginationDto(),
  ) {
    const where = {
      isActive: true,
      ...(city
        ? { branches: { some: { city: { contains: city, mode: 'insensitive' as const }, isActive: true } } }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.pharmacy.count({ where }),
      this.prisma.pharmacy.findMany({
        where,
        include: {
          _count: { select: { branches: { where: { isActive: true } } } },
          branches: {
            where: { isActive: true },
            select: {
              id: true, name: true, city: true, suburb: true, isVerified: true,
              latitude: true, longitude: true, address: true, phone: true,
            },
          },
        },
        orderBy: { name: 'asc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
    ]);

    return paginate(items, total, pagination);
  }

  async findPharmacyById(id: string) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { id, isActive: true },
      include: {
        branches: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
          include: {
            _count: { select: { inventory: { where: { inStock: true } } } },
          },
        },
        staff: {
          where: { branchId: null },
          include: {
            user: { select: { id: true, firstName: true, lastName: true } },
          },
        },
        _count: { select: { branches: true } },
      },
    });
    if (!pharmacy) throw new NotFoundException('Pharmacy not found');
    return pharmacy;
  }

  async updatePharmacy(id: string, dto: UpdatePharmacyDto, userId: string) {
    await this.assertPharmacyAccess(id, userId);
    return this.prisma.pharmacy.update({ where: { id }, data: dto });
  }

  async findPendingPharmacies() {
    return this.prisma.pharmacy.findMany({
      where: { isApproved: false },
      include: {
        branches: { where: { isActive: true }, select: { id: true, name: true, city: true, address: true, phone: true } },
        staff: { where: { branchId: null }, include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async approvePharmacy(id: string) {
    const p = await this.prisma.pharmacy.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('Pharmacy not found');
    await this.prisma.pharmacyBranch.updateMany({ where: { pharmacyId: id }, data: { isActive: true } });
    return this.prisma.pharmacy.update({ where: { id }, data: { isApproved: true, isActive: true } });
  }

  async rejectPharmacy(id: string) {
    const p = await this.prisma.pharmacy.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('Pharmacy not found');
    return this.prisma.pharmacy.update({ where: { id }, data: { isApproved: false, isActive: false } });
  }

  async regenerateWebhookKey(pharmacyId: string, branchId: string, userId: string) {
    await this.assertBranchAccess(pharmacyId, branchId, userId);
    const key = randomBytes(24).toString('hex');
    return this.prisma.pharmacyBranch.update({
      where: { id: branchId },
      data:  { webhookKey: key },
      select: { id: true, name: true, webhookKey: true },
    });
  }

  async getBranchByWebhookKey(key: string) {
    const branch = await this.prisma.pharmacyBranch.findUnique({
      where: { webhookKey: key },
      select: { id: true, pharmacyId: true, isActive: true },
    });
    if (!branch || !branch.isActive) throw new NotFoundException('Invalid webhook key');
    return branch;
  }

  // ── Branches ─────────────────────────────────────────────────────────────

  async addBranch(pharmacyId: string, dto: CreateBranchDto, userId: string) {
    await this.assertPharmacyAccess(pharmacyId, userId);
    return this.prisma.pharmacyBranch.create({
      data: { ...dto, pharmacyId },
    });
  }

  async listBranches(pharmacyId: string) {
    await this.findPharmacyById(pharmacyId); // 404 guard
    return this.prisma.pharmacyBranch.findMany({
      where: { pharmacyId, isActive: true },
      include: {
        _count: { select: { inventory: { where: { inStock: true } }, reservations: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findBranchById(pharmacyId: string, branchId: string) {
    const branch = await this.prisma.pharmacyBranch.findFirst({
      where: { id: branchId, pharmacyId, isActive: true },
      include: {
        pharmacy: { select: { id: true, name: true, website: true } },
        inventory: {
          where: { inStock: true, isActive: true },
          include: {
            drug: {
              select: { name: true, category: true, requiresPrescription: true },
            },
          },
          orderBy: { drug: { name: 'asc' } },
        },
        _count: { select: { favorites: true } },
      },
    });
    if (!branch) throw new NotFoundException('Branch not found');
    return branch;
  }

  async updateBranch(
    pharmacyId: string,
    branchId: string,
    dto: UpdateBranchDto,
    userId: string,
  ) {
    await this.assertBranchAccess(pharmacyId, branchId, userId);
    await this.findBranchById(pharmacyId, branchId); // 404 guard

    return this.prisma.pharmacyBranch.update({
      where: { id: branchId },
      data: dto,
    });
  }

  async deactivateBranch(
    pharmacyId: string,
    branchId: string,
    userId: string,
  ) {
    await this.assertPharmacyAccess(pharmacyId, userId);
    return this.prisma.pharmacyBranch.update({
      where: { id: branchId },
      data: { isActive: false },
    });
  }

  // ── Pharmacist-scoped view ────────────────────────────────────────────────

  /**
   * Returns pharmacies + the specific branches this user has access to.
   * - PharmacyStaff with branchId=null → access to all branches (owner/manager).
   * - PharmacyStaff with branchId set  → access to that branch only.
   * Multiple staff entries for the same pharmacy are merged.
   */
  async findMyPharmacies(userId: string) {
    const staffEntries = await this.prisma.pharmacyStaff.findMany({
      where: { userId },
      include: {
        pharmacy: {
          include: {
            branches: {
              orderBy: { name: 'asc' },
              select: {
                id: true, name: true, address: true, suburb: true, city: true,
                latitude: true, longitude: true, phone: true, whatsapp: true,
                email: true, openingTime: true, closingTime: true, isOpen24h: true,
                isActive: true, webhookKey: true, paymentMethods: true, acceptedMedicalAids: true,
              },
            },
          },
        },
      },
    });

    // Group entries by pharmacy, merging branch access from multiple staff rows
    const pharmacyMap = new Map<string, {
      pharmacy: (typeof staffEntries)[number]['pharmacy'];
      accessibleBranchIds: Set<string | null>;
      isOwner: boolean;
    }>();

    for (const entry of staffEntries) {
      if (!pharmacyMap.has(entry.pharmacyId)) {
        pharmacyMap.set(entry.pharmacyId, {
          pharmacy: entry.pharmacy,
          accessibleBranchIds: new Set(),
          isOwner: false,
        });
      }
      const bucket = pharmacyMap.get(entry.pharmacyId)!;
      bucket.accessibleBranchIds.add(entry.branchId); // null = pharmacy-wide
      if (entry.isOwner) bucket.isOwner = true;
    }

    const result: Array<{
      id: string; name: string; legalName: string | null; description: string | null;
      logoUrl: string | null; website: string | null; isOwner: boolean; branches: typeof staffEntries[number]['pharmacy']['branches'];
    }> = [];
    for (const [, { pharmacy, accessibleBranchIds, isOwner }] of pharmacyMap) {
      // Skip suspended pharmacies (approved but deactivated by admin)
      if (!pharmacy.isActive && pharmacy.isApproved) continue;

      const branches = accessibleBranchIds.has(null)
        ? pharmacy.branches                                            // pharmacy-wide: all branches
        : pharmacy.branches.filter(b => accessibleBranchIds.has(b.id)); // branch-specific

      result.push({
        id:          pharmacy.id,
        name:        pharmacy.name,
        legalName:   pharmacy.legalName,
        description: pharmacy.description,
        logoUrl:     pharmacy.logoUrl,
        website:     pharmacy.website,
        isOwner,
        branches,
      });
    }

    return result;
  }

  // ── Staff management ─────────────────────────────────────────────────────

  async listStaff(pharmacyId: string, actorId: string) {
    await this.assertPharmacyAccess(pharmacyId, actorId);
    return this.prisma.pharmacyStaff.findMany({
      where: { pharmacyId },
      include: {
        user:   { select: { id: true, firstName: true, lastName: true, email: true, role: true } },
        branch: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async addStaff(pharmacyId: string, dto: AddStaffDto, actorId: string) {
    const actorEntry = await this.assertPharmacyAccess(pharmacyId, actorId);

    // Only owners can grant pharmacy-wide access
    if (!dto.branchId && !actorEntry.isOwner) {
      throw new ForbiddenException('Only pharmacy owners can grant pharmacy-wide access');
    }

    const targetUser = await this.prisma.user.findUnique({
      where:  { email: dto.email },
      select: { id: true, role: true },
    });
    if (!targetUser) throw new NotFoundException('User not found');
    if (targetUser.role !== 'PHARMACIST') {
      throw new BadRequestException('User must have PHARMACIST role');
    }

    // Prevent adding self
    if (targetUser.id === actorId) {
      throw new BadRequestException('Cannot add yourself as staff');
    }

    // Resolve and validate branch if specified
    const resolvedBranchId = dto.branchId ?? null;
    if (resolvedBranchId) {
      const branch = await this.prisma.pharmacyBranch.findFirst({
        where: { id: resolvedBranchId, pharmacyId },
        select: { id: true },
      });
      if (!branch) throw new NotFoundException('Branch not found in this pharmacy');
    }

    // Enforce application-level uniqueness (DB unique allows multiple NULLs)
    const existing = await this.prisma.pharmacyStaff.findFirst({
      where: { userId: targetUser.id, pharmacyId, branchId: resolvedBranchId },
    });
    if (existing) throw new ConflictException('Staff member already has this access');

    return this.prisma.pharmacyStaff.create({
      data: {
        userId:    targetUser.id,
        pharmacyId,
        branchId:  resolvedBranchId,
        isOwner:   dto.isOwner ?? false,
      },
      include: {
        user:   { select: { id: true, firstName: true, lastName: true, email: true } },
        branch: { select: { id: true, name: true } },
      },
    });
  }

  async removeStaff(pharmacyId: string, staffEntryId: string, actorId: string) {
    const actorEntry = await this.assertPharmacyAccess(pharmacyId, actorId);

    const entry = await this.prisma.pharmacyStaff.findFirst({
      where: { id: staffEntryId, pharmacyId },
    });
    if (!entry) throw new NotFoundException('Staff entry not found');
    if (entry.userId === actorId) throw new ForbiddenException('Cannot remove your own access');

    // Only owners can remove pharmacy-wide staff entries
    if (!entry.branchId && !actorEntry.isOwner) {
      throw new ForbiddenException('Only pharmacy owners can remove pharmacy-wide access');
    }

    await this.prisma.pharmacyStaff.delete({ where: { id: staffEntryId } });
  }

  // ── Access helpers ───────────────────────────────────────────────────────

  /**
   * Branch-level access check.
   * Passes if the user has a PharmacyStaff entry with branchId=null (pharmacy-wide)
   * OR branchId matching the specific branch.
   */
  async assertBranchAccess(pharmacyId: string, branchId: string, userId: string) {
    const staff = await this.prisma.pharmacyStaff.findFirst({
      where: {
        userId,
        pharmacyId,
        OR: [{ branchId: null }, { branchId }],
      },
    });
    if (!staff) {
      throw new ForbiddenException('You are not authorised for this branch');
    }
    return staff;
  }

  /**
   * Pharmacy-level access check.
   * Requires a PharmacyStaff entry with branchId=null (pharmacy-wide / owner access).
   * Branch-specific staff members cannot perform pharmacy-level actions.
   */
  async assertPharmacyAccess(pharmacyId: string, userId: string) {
    const staff = await this.prisma.pharmacyStaff.findFirst({
      where: { userId, pharmacyId, branchId: null },
    });
    if (!staff) {
      throw new ForbiddenException('You do not have pharmacy-level access');
    }
    return staff;
  }
}
