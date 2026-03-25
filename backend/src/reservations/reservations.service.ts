import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PharmacyResponseAction, ReservationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { RespondReservationDto } from './dto/respond-reservation.dto';

const HOLD_HOURS = 4; // Reservation expires after 4 hours

// Fields returned to the patient for their reservation list
const RESERVATION_INCLUDE = {
  inventoryItem: {
    include: {
      drug: { select: { name: true, category: true, requiresPrescription: true } },
    },
  },
  branch: {
    select: {
      id: true,
      name: true,
      address: true,
      city: true,
      phone: true,
      whatsapp: true,
      pharmacy: { select: { name: true } },
    },
  },
  response: true,
} as const;

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Create ───────────────────────────────────────────────────────────────

  async create(dto: CreateReservationDto, userId: string) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: dto.inventoryItemId },
      select: {
        id: true,
        branchId: true,
        inStock: true,
        quantityPacks: true,
        pricePerPack: true,
        isActive: true,
      },
    });

    if (!item || !item.isActive) {
      throw new NotFoundException('Inventory item not found');
    }
    if (!item.inStock || item.quantityPacks < 1) {
      throw new BadRequestException('This item is currently out of stock');
    }
    if (dto.quantityPacks > item.quantityPacks) {
      throw new BadRequestException(
        `Only ${item.quantityPacks} pack(s) available — you requested ${dto.quantityPacks}`,
      );
    }
    if (item.branchId !== dto.branchId) {
      throw new BadRequestException('Branch and inventory item do not match');
    }

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + HOLD_HOURS);

    return this.prisma.reservation.create({
      data: {
        userId,
        branchId: dto.branchId,
        inventoryItemId: dto.inventoryItemId,
        quantityPacks: dto.quantityPacks,
        priceSnapshot: item.pricePerPack,
        notes: dto.notes,
        expiresAt,
      },
      include: RESERVATION_INCLUDE,
    });
  }

  // ── Patient reads ────────────────────────────────────────────────────────

  async listMine(userId: string) {
    return this.prisma.reservation.findMany({
      where: { userId },
      include: RESERVATION_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findMine(id: string, userId: string) {
    const r = await this.prisma.reservation.findFirst({
      where: { id, userId },
      include: RESERVATION_INCLUDE,
    });
    if (!r) throw new NotFoundException('Reservation not found');
    return r;
  }

  // ── Patient cancels ──────────────────────────────────────────────────────

  async cancel(id: string, userId: string) {
    const r = await this.findMine(id, userId);

    if (!['PENDING', 'CONFIRMED'].includes(r.status)) {
      throw new BadRequestException(
        `Cannot cancel a reservation with status "${r.status}"`,
      );
    }

    return this.prisma.reservation.update({
      where: { id },
      data: { status: ReservationStatus.CANCELLED },
      include: RESERVATION_INCLUDE,
    });
  }

  // ── Pharmacy reads & actions ─────────────────────────────────────────────

  async listForBranch(branchId: string, userId: string) {
    await this.assertBranchStaff(branchId, userId);

    return this.prisma.reservation.findMany({
      where: {
        branchId,
        status: { in: ['PENDING', 'CONFIRMED', 'READY'] },
      },
      include: {
        ...RESERVATION_INCLUDE,
        user: { select: { firstName: true, lastName: true, phone: true, email: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** All active reservations across every branch this user has access to. */
  async listAll(userId: string) {
    const staffRows = await this.prisma.pharmacyStaff.findMany({
      where:  { userId },
      select: { pharmacyId: true, branchId: true },
    });

    if (staffRows.length === 0) return [];

    // Pharmacy-wide entries (branchId=null) expand to all branches of that pharmacy
    const pharmacyWideIds = staffRows
      .filter(r => r.branchId === null)
      .map(r => r.pharmacyId);

    const specificBranchIds = staffRows
      .filter(r => r.branchId !== null)
      .map(r => r.branchId as string);

    const accessibleBranchIds: string[] = [...specificBranchIds];

    if (pharmacyWideIds.length > 0) {
      const branches = await this.prisma.pharmacyBranch.findMany({
        where:  { pharmacyId: { in: pharmacyWideIds } },
        select: { id: true },
      });
      accessibleBranchIds.push(...branches.map(b => b.id));
    }

    const uniqueBranchIds = [...new Set(accessibleBranchIds)];
    if (uniqueBranchIds.length === 0) return [];

    return this.prisma.reservation.findMany({
      where: {
        branchId: { in: uniqueBranchIds },
        status:   { in: ['PENDING', 'CONFIRMED', 'READY'] },
      },
      include: {
        ...RESERVATION_INCLUDE,
        user: { select: { firstName: true, lastName: true, phone: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Pharmacy staff responds to a reservation — confirm or decline.
   * Creates a PharmacyResponse record and updates the reservation status
   * atomically in a transaction.
   */
  async respond(
    id: string,
    dto: RespondReservationDto,
    staffUserId: string,
  ) {
    const r = await this.prisma.reservation.findUnique({
      where: { id },
      include: { branch: { select: { pharmacyId: true } } },
    });
    if (!r) throw new NotFoundException('Reservation not found');

    await this.assertBranchStaff(r.branchId, staffUserId);

    if (r.status !== ReservationStatus.PENDING) {
      throw new BadRequestException(
        `Can only respond to PENDING reservations — current status: ${r.status}`,
      );
    }

    const newStatus =
      dto.action === PharmacyResponseAction.CONFIRMED
        ? ReservationStatus.CONFIRMED
        : ReservationStatus.DECLINED;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.reservation.update({
        where: { id },
        data: { status: newStatus },
        include: RESERVATION_INCLUDE,
      });

      await tx.pharmacyResponse.create({
        data: {
          reservationId: id,
          respondedById: staffUserId,
          action: dto.action,
          message: dto.message,
        },
      });

      return updated;
    });
  }

  /**
   * Mark reservation as READY — medicine is physically set aside.
   */
  async markReady(id: string, staffUserId: string) {
    const r = await this.prisma.reservation.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Reservation not found');

    await this.assertBranchStaff(r.branchId, staffUserId);

    if (r.status !== ReservationStatus.CONFIRMED) {
      throw new BadRequestException('Only CONFIRMED reservations can be marked READY');
    }

    return this.prisma.reservation.update({
      where: { id },
      data: { status: ReservationStatus.READY },
      include: RESERVATION_INCLUDE,
    });
  }

  /**
   * Mark as COLLECTED when the patient picks up the medicine.
   */
  async markCollected(id: string, staffUserId: string) {
    const r = await this.prisma.reservation.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Reservation not found');

    await this.assertBranchStaff(r.branchId, staffUserId);

    if (r.status !== ReservationStatus.READY) {
      throw new BadRequestException('Only READY reservations can be marked COLLECTED');
    }

    return this.prisma.reservation.update({
      where: { id },
      data: { status: ReservationStatus.COLLECTED },
      include: RESERVATION_INCLUDE,
    });
  }

  // ── Expiry sweep (called by a scheduled job / cron) ──────────────────────

  async expireOverdue() {
    const result = await this.prisma.reservation.updateMany({
      where: {
        status: { in: [ReservationStatus.PENDING, ReservationStatus.CONFIRMED] },
        expiresAt: { lt: new Date() },
      },
      data: { status: ReservationStatus.EXPIRED },
    });
    return { expired: result.count };
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  private async assertBranchStaff(branchId: string, userId: string) {
    const branch = await this.prisma.pharmacyBranch.findUnique({
      where: { id: branchId },
      select: { pharmacyId: true },
    });
    if (!branch) throw new NotFoundException('Branch not found');

    const staff = await this.prisma.pharmacyStaff.findFirst({
      where: {
        userId,
        pharmacyId: branch.pharmacyId,
        OR: [{ branchId: null }, { branchId }],
      },
    });
    if (!staff) {
      throw new ForbiddenException('You are not authorised to manage this branch');
    }
    return staff;
  }
}
