import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PharmaciesService } from '../pharmacies/pharmacies.service';
import { UpsertInventoryDto } from './dto/upsert-inventory.dto';

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pharmacies: PharmaciesService,
  ) {}

  /**
   * Create or update a drug's stock entry at a branch.
   *
   * The unique key is (branchId, drugId, form, strength) — the pharmacist
   * can stock both "Amoxicillin 250mg Capsule" and "Amoxicillin 500mg Capsule"
   * as separate rows.
   */
  async upsert(branchId: string, dto: UpsertInventoryDto, userId: string) {
    // Resolve pharmacyId from branchId so we can check staff membership
    const branch = await this.prisma.pharmacyBranch.findUnique({
      where: { id: branchId },
      select: { pharmacyId: true },
    });
    if (!branch) throw new NotFoundException('Branch not found');

    await this.pharmacies.assertBranchAccess(branch.pharmacyId, branchId, userId);

    // Verify the drug exists
    const drug = await this.prisma.drug.findUnique({
      where: { id: dto.drugId },
      select: { id: true },
    });
    if (!drug) throw new NotFoundException(`Drug with id "${dto.drugId}" not found`);

    const inStock = dto.inStock ?? dto.quantityPacks > 0;
    const pricePerUnit =
      dto.packSize > 0
        ? parseFloat((dto.pricePerPack / dto.packSize).toFixed(4))
        : undefined;

    console.log(
      JSON.stringify({
        event:     'INVENTORY_UPSERT',
        branchId,
        drugId:    dto.drugId,
        userId,
        changes:   { pricePerPack: dto.pricePerPack, quantityPacks: dto.quantityPacks, inStock },
        reason:    dto.reason ?? null,
        timestamp: new Date().toISOString(),
      }),
    );

    return this.prisma.inventoryItem.upsert({
      where: {
        branchId_drugId_form_strength: {
          branchId,
          drugId: dto.drugId,
          form: dto.form,
          strength: dto.strength,
        },
      },
      create: {
        branchId,
        drugId: dto.drugId,
        brandName: dto.brandName,
        form: dto.form,
        strength: dto.strength,
        packSize: dto.packSize,
        unit: dto.unit ?? 'tablet',
        pricePerPack: dto.pricePerPack,
        pricePerUnit,
        quantityPacks: dto.quantityPacks,
        inStock,
        expiryYear: dto.expiryYear,
        expiryMonth: dto.expiryMonth,
        updatedBy: userId,
      },
      update: {
        brandName: dto.brandName,
        packSize: dto.packSize,
        ...(dto.unit ? { unit: dto.unit } : {}),
        pricePerPack: dto.pricePerPack,
        pricePerUnit,
        quantityPacks: dto.quantityPacks,
        inStock,
        ...(dto.expiryYear ? { expiryYear: dto.expiryYear } : {}),
        ...(dto.expiryMonth ? { expiryMonth: dto.expiryMonth } : {}),
        updatedBy: userId,
      },
      include: {
        drug: {
          select: { name: true, category: true, requiresPrescription: true, isControlled: true },
        },
      },
    });
  }

  async listForBranch(branchId: string, inStockOnly = false) {
    return this.prisma.inventoryItem.findMany({
      where: {
        branchId,
        isActive: true,
        ...(inStockOnly ? { inStock: true } : {}),
      },
      include: {
        drug: {
          select: {
            name: true,
            category: true,
            requiresPrescription: true,
            isControlled: true,
            aliases: { where: { isActive: true }, select: { name: true, type: true } },
          },
        },
      },
      orderBy: [{ drug: { name: 'asc' } }, { strength: 'asc' }],
    });
  }

  async findOne(branchId: string, itemId: string) {
    const item = await this.prisma.inventoryItem.findFirst({
      where: { id: itemId, branchId, isActive: true },
      include: { drug: true },
    });
    if (!item) throw new NotFoundException('Inventory item not found');
    return item;
  }

  async toggleStock(
    branchId: string,
    itemId: string,
    inStock: boolean,
    userId: string,
    reason?: string,
  ) {
    const item = await this.findOne(branchId, itemId);

    const branch = await this.prisma.pharmacyBranch.findUnique({
      where: { id: branchId },
      select: { pharmacyId: true },
    });
    await this.pharmacies.assertBranchAccess(branch!.pharmacyId, branchId, userId);

    console.log(
      JSON.stringify({
        event:     'INVENTORY_STOCK_TOGGLE',
        itemId:    item.id,
        userId,
        branchId,
        changes:   { inStock: { from: item.inStock, to: inStock } },
        reason:    reason ?? null,
        timestamp: new Date().toISOString(),
      }),
    );

    return this.prisma.inventoryItem.update({
      where: { id: item.id },
      data:  { inStock, updatedBy: userId },
      include: {
        drug: {
          select: { name: true, category: true, requiresPrescription: true, isControlled: true },
        },
      },
    });
  }

  async importFromCsv(branchId: string, csv: string, userId: string) {
    const branch = await this.prisma.pharmacyBranch.findUnique({
      where: { id: branchId },
      select: { pharmacyId: true },
    });
    if (!branch) throw new NotFoundException('Branch not found');
    await this.pharmacies.assertBranchAccess(branch.pharmacyId, branchId, userId);

    const lines = csv.trim().split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) return { imported: 0, skipped: [], errors: ['CSV has no data rows'] };

    // Parse header
    const header = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/["\s]/g, ''));

    const results = { imported: 0, skipped: [] as string[], errors: [] as string[] };

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const row: Record<string, string> = {};
      header.forEach((h, idx) => { row[h] = values[idx] ?? ''; });

      const drugName = row['drug_name'];
      if (!drugName) { results.skipped.push(`Row ${i + 1}: missing drug_name`); continue; }

      const drug = await this.prisma.drug.findFirst({
        where: {
          OR: [
            { name: { equals: drugName, mode: 'insensitive' } },
            { aliases: { some: { name: { equals: drugName, mode: 'insensitive' }, isActive: true } } },
          ],
        },
      });

      if (!drug) { results.skipped.push(`Row ${i + 1}: drug "${drugName}" not in catalogue`); continue; }

      const strength     = row['strength']  || 'N/A';
      const form         = (row['form']?.toUpperCase() as any) || 'OTHER';
      const quantityPacks = parseInt(row['quantity_packs'] || '0', 10);
      const pricePerPack  = parseFloat(row['price_per_pack'] || '0') || 0;
      const packSize      = parseInt(row['pack_size'] || '1', 10) || 1;
      const unit          = row['unit']        || 'tablet';
      const brandName     = row['brand_name']  || undefined;
      const inStock       = row['in_stock']    ? row['in_stock'].toLowerCase() !== 'false' : quantityPacks > 0;
      const expiryYear    = row['expiry_year']  ? parseInt(row['expiry_year'], 10)  : undefined;
      const expiryMonth   = row['expiry_month'] ? parseInt(row['expiry_month'], 10) : undefined;

      try {
        await this.prisma.inventoryItem.upsert({
          where: { branchId_drugId_form_strength: { branchId, drugId: drug.id, form, strength } },
          create: {
            branchId, drugId: drug.id, brandName, form, strength, packSize, unit,
            pricePerPack, quantityPacks, inStock, expiryYear, expiryMonth, updatedBy: userId,
          },
          update: {
            brandName, packSize, unit, pricePerPack, quantityPacks, inStock,
            ...(expiryYear  ? { expiryYear }  : {}),
            ...(expiryMonth ? { expiryMonth } : {}),
            updatedBy: userId,
          },
        });
        results.imported++;
      } catch (err: any) {
        results.errors.push(`Row ${i + 1} (${drugName}): ${err.message}`);
      }
    }

    return results;
  }

  async remove(branchId: string, itemId: string, userId: string) {
    const item = await this.findOne(branchId, itemId);

    const branch = await this.prisma.pharmacyBranch.findUnique({
      where: { id: branchId },
      select: { pharmacyId: true },
    });
    await this.pharmacies.assertBranchAccess(branch!.pharmacyId, branchId, userId);

    // Soft-delete to preserve reservation history
    return this.prisma.inventoryItem.update({
      where: { id: item.id },
      data: { isActive: false, inStock: false },
    });
  }

  /** Exposed for use by InventoryController when guarding the all=true query param */
  async assertBranchAccess(pharmacyId: string, branchId: string, userId: string) {
    return this.pharmacies.assertBranchAccess(pharmacyId, branchId, userId);
  }
}
