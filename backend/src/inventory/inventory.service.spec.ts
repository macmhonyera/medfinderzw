import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { DrugForm } from '@prisma/client';
import { InventoryService } from './inventory.service';
import { PrismaService } from '../prisma/prisma.service';
import { PharmaciesService } from '../pharmacies/pharmacies.service';

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const MOCK_BRANCH = {
  id:         'branch-001',
  pharmacyId: 'pharm-001',
  name:       'CBD Branch',
  isActive:   true,
};

const MOCK_DRUG = { id: 'drug-001' };

const MOCK_ITEM = {
  id:            'inv-001',
  branchId:      'branch-001',
  drugId:        'drug-001',
  brandName:     null,
  form:          DrugForm.TABLET,
  strength:      '500mg',
  packSize:      24,
  unit:          'tablet',
  pricePerPack:  1.50,
  pricePerUnit:  0.0625,
  quantityPacks: 80,
  inStock:       true,
  isActive:      true,
  expiryYear:    null,
  expiryMonth:   null,
  updatedBy:     null,
  drug: {
    name:                 'Paracetamol',
    category:             'Analgesic',
    requiresPrescription: false,
    isControlled:         false,
    aliases:              [],
  },
};

const UPSERT_DTO = {
  drugId:        'drug-001',
  form:          DrugForm.TABLET,
  strength:      '500mg',
  packSize:      24,
  pricePerPack:  1.50,
  quantityPacks: 80,
};

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('InventoryService', () => {
  let service: InventoryService;
  let prisma: any;
  let pharmacies: { assertBranchAccess: jest.Mock };

  beforeEach(async () => {
    prisma = {
      pharmacyBranch: {
        findUnique: jest.fn().mockResolvedValue(MOCK_BRANCH),
      },
      drug: {
        findUnique: jest.fn().mockResolvedValue(MOCK_DRUG),
      },
      inventoryItem: {
        upsert:    jest.fn().mockResolvedValue(MOCK_ITEM),
        findFirst: jest.fn().mockResolvedValue(MOCK_ITEM),
        findMany:  jest.fn().mockResolvedValue([MOCK_ITEM]),
        update:    jest.fn().mockResolvedValue({ ...MOCK_ITEM, inStock: false }),
      },
    };

    pharmacies = {
      assertBranchAccess: jest.fn().mockResolvedValue({ userId: 'user-001', pharmacyId: 'pharm-001', isOwner: true }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryService,
        { provide: PrismaService,    useValue: prisma     },
        { provide: PharmaciesService, useValue: pharmacies },
      ],
    }).compile();

    service = module.get<InventoryService>(InventoryService);
  });

  // ── upsert ──────────────────────────────────────────────────────────────────

  describe('upsert', () => {
    it('creates an inventory item when none exists', async () => {
      const result = await service.upsert('branch-001', UPSERT_DTO, 'user-001');

      expect(prisma.inventoryItem.upsert).toHaveBeenCalledTimes(1);
      expect(result.id).toBe('inv-001');
    });

    it('defaults inStock to true when quantityPacks > 0', async () => {
      await service.upsert('branch-001', { ...UPSERT_DTO, quantityPacks: 5 }, 'user-001');

      const upsertCall = prisma.inventoryItem.upsert.mock.calls[0][0];
      expect(upsertCall.create.inStock).toBe(true);
    });

    it('defaults inStock to false when quantityPacks is 0', async () => {
      await service.upsert('branch-001', { ...UPSERT_DTO, quantityPacks: 0 }, 'user-001');

      const upsertCall = prisma.inventoryItem.upsert.mock.calls[0][0];
      expect(upsertCall.create.inStock).toBe(false);
    });

    it('verifies staff authorisation before saving', async () => {
      await service.upsert('branch-001', UPSERT_DTO, 'user-001');

      expect(pharmacies.assertBranchAccess).toHaveBeenCalledWith('pharm-001', 'branch-001', 'user-001');
    });

    it('throws NotFoundException when branch does not exist', async () => {
      prisma.pharmacyBranch.findUnique.mockResolvedValue(null);

      await expect(
        service.upsert('ghost-branch', UPSERT_DTO, 'user-001'),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when drug does not exist', async () => {
      prisma.drug.findUnique.mockResolvedValue(null);

      await expect(
        service.upsert('branch-001', { ...UPSERT_DTO, drugId: 'ghost-drug' }, 'user-001'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ── toggleStock ─────────────────────────────────────────────────────────────

  describe('toggleStock', () => {
    it('sets inStock to false', async () => {
      await service.toggleStock('branch-001', 'inv-001', false, 'user-001');

      expect(prisma.inventoryItem.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ inStock: false }),
        }),
      );
    });

    it('sets inStock to true', async () => {
      prisma.inventoryItem.update.mockResolvedValue({ ...MOCK_ITEM, inStock: true });
      await service.toggleStock('branch-001', 'inv-001', true, 'user-001');

      expect(prisma.inventoryItem.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ inStock: true }),
        }),
      );
    });

    it('stamps updatedBy with the acting userId', async () => {
      await service.toggleStock('branch-001', 'inv-001', false, 'user-pharmacist');

      const updateArgs = prisma.inventoryItem.update.mock.calls[0][0];
      expect(updateArgs.data.updatedBy).toBe('user-pharmacist');
    });

    it('throws ForbiddenException for unauthorised users', async () => {
      pharmacies.assertBranchAccess.mockRejectedValue(new ForbiddenException());

      await expect(
        service.toggleStock('branch-001', 'inv-001', false, 'intruder'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws NotFoundException when item does not exist', async () => {
      prisma.inventoryItem.findFirst.mockResolvedValue(null);

      await expect(
        service.toggleStock('branch-001', 'ghost-item', false, 'user-001'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ── listForBranch ────────────────────────────────────────────────────────────

  describe('listForBranch', () => {
    it('includes all active items when inStockOnly is false', async () => {
      const results = await service.listForBranch('branch-001', false);

      const where = prisma.inventoryItem.findMany.mock.calls[0][0].where;
      expect(where).not.toHaveProperty('inStock');
      expect(results).toHaveLength(1);
    });

    it('restricts to inStock items when inStockOnly is true', async () => {
      await service.listForBranch('branch-001', true);

      const where = prisma.inventoryItem.findMany.mock.calls[0][0].where;
      expect(where.inStock).toBe(true);
    });

    it('only returns isActive items', async () => {
      await service.listForBranch('branch-001', false);

      const where = prisma.inventoryItem.findMany.mock.calls[0][0].where;
      expect(where.isActive).toBe(true);
    });
  });

  // ── remove ───────────────────────────────────────────────────────────────────

  describe('remove', () => {
    it('soft-deletes: sets isActive=false and inStock=false', async () => {
      await service.remove('branch-001', 'inv-001', 'user-001');

      expect(prisma.inventoryItem.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { isActive: false, inStock: false },
        }),
      );
    });

    it('does not permanently delete the row', async () => {
      await service.remove('branch-001', 'inv-001', 'user-001');

      // delete should never be called
      expect(prisma.inventoryItem.delete).toBeUndefined();
    });
  });
});
