import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PharmaciesService } from '../pharmacies/pharmacies.service';
import { WebhookPayloadDto } from './dto/webhook-payload.dto';

@Injectable()
export class IntegrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pharmacies: PharmaciesService,
  ) {}

  /**
   * Called when a POS system pushes a stock update via webhook.
   * Resolves the branch from the webhook key, finds the drug by name,
   * then upserts the inventory item.
   */
  async handleWebhook(webhookKey: string, payload: WebhookPayloadDto) {
    const branch = await this.pharmacies.getBranchByWebhookKey(webhookKey);

    // Find drug by name (case-insensitive) or alias
    const drug = await this.prisma.drug.findFirst({
      where: {
        OR: [
          { name: { equals: payload.drug, mode: 'insensitive' } },
          { aliases: { some: { name: { equals: payload.drug, mode: 'insensitive' }, isActive: true } } },
        ],
      },
    });

    if (!drug) {
      throw new BadRequestException(
        `Drug "${payload.drug}" not found in catalogue. Add it via the dashboard first.`,
      );
    }

    const strength     = payload.strength     ?? 'N/A';
    const quantityPacks = payload.quantityPacks ?? 0;
    const inStock      = payload.inStock       ?? quantityPacks > 0;
    const pricePerPack = payload.pricePerPack  ?? 0;

    const item = await this.prisma.inventoryItem.upsert({
      where: {
        branchId_drugId_form_strength: {
          branchId: branch.id,
          drugId:   drug.id,
          form:     payload.form ?? 'OTHER',
          strength,
        },
      },
      create: {
        branchId:     branch.id,
        drugId:       drug.id,
        form:         payload.form ?? 'OTHER',
        strength,
        pricePerPack,
        quantityPacks,
        inStock,
        updatedBy:    'webhook',
      },
      update: {
        quantityPacks,
        inStock,
        ...(pricePerPack > 0 ? { pricePerPack } : {}),
        updatedBy: 'webhook',
      },
      include: { drug: { select: { name: true, category: true } } },
    });

    console.log(JSON.stringify({
      event: 'WEBHOOK_STOCK_UPDATE',
      branchId: branch.id,
      drug: drug.name,
      strength,
      quantityPacks,
      inStock,
      timestamp: new Date().toISOString(),
    }));

    return { updated: true, item };
  }
}
